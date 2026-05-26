import * as accountsService from "../../services/accounts.service";
import * as accountsRepository from "../../repositories/accounts.repository";
import { AppError } from "../../middleware/errorHandler";

jest.mock("../../repositories/accounts.repository");

const mockedRepo = jest.mocked(accountsRepository);

const mockAccount = {
  accountNumber: "01000001",
  sortCode: "10-10-10",
  name: "Personal Account",
  accountType: "personal",
  balance: 0 as unknown as import("@prisma/client").Prisma.Decimal,
  currency: "GBP",
  userId: "user-1",
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("accountsService", () => {
  describe("createAccount", () => {
    it("generates an account number and delegates to the repository", async () => {
      mockedRepo.createAccount.mockResolvedValue(mockAccount);

      const result = await accountsService.createAccount("user-1", {
        name: "Personal Account",
        accountType: "personal",
      });

      expect(mockedRepo.createAccount).toHaveBeenCalledTimes(1);
      const callArg = mockedRepo.createAccount.mock.calls[0][0];
      expect(callArg.userId).toBe("user-1");
      expect(callArg.accountNumber).toMatch(/^01\d{6}$/);
      expect(result).toEqual(mockAccount);
    });
  });

  describe("listAccounts", () => {
    it("returns all accounts for the given user", async () => {
      mockedRepo.listAccountsByUserId.mockResolvedValue([mockAccount]);

      const result = await accountsService.listAccounts("user-1");

      expect(mockedRepo.listAccountsByUserId).toHaveBeenCalledWith("user-1");
      expect(result).toEqual([mockAccount]);
    });
  });

  describe("getAccount", () => {
    it("returns the account when it exists and belongs to the user", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue(mockAccount);

      const result = await accountsService.getAccount("user-1", "01000001");

      expect(result).toEqual(mockAccount);
    });

    it("throws 404 when the account does not exist", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue(null);

      await expect(
        accountsService.getAccount("user-1", "01000001"),
      ).rejects.toThrow(new AppError(404, "Account not found"));
    });

    it("throws 403 when the account belongs to a different user", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue({
        ...mockAccount,
        userId: "user-2",
      });

      await expect(
        accountsService.getAccount("user-1", "01000001"),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });
  });

  describe("updateAccount", () => {
    it("updates and returns the account when ownership is valid", async () => {
      const updated = { ...mockAccount, name: "Renamed Account" };
      mockedRepo.findAccountByNumber.mockResolvedValue(mockAccount);
      mockedRepo.updateAccount.mockResolvedValue(updated);

      const result = await accountsService.updateAccount("user-1", "01000001", {
        name: "Renamed Account",
      });

      expect(mockedRepo.updateAccount).toHaveBeenCalledWith("01000001", {
        name: "Renamed Account",
      });
      expect(result).toEqual(updated);
    });

    it("throws 404 when the account does not exist", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue(null);

      await expect(
        accountsService.updateAccount("user-1", "01000001", { name: "X" }),
      ).rejects.toThrow(new AppError(404, "Account not found"));
    });

    it("throws 403 when the account belongs to a different user", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue({
        ...mockAccount,
        userId: "user-2",
      });

      await expect(
        accountsService.updateAccount("user-1", "01000001", { name: "X" }),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });
  });

  describe("deleteAccount", () => {
    it("deletes the account when ownership is valid and no transactions exist", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue(mockAccount);
      mockedRepo.accountHasTransactions.mockResolvedValue(false);
      mockedRepo.deleteAccount.mockResolvedValue(mockAccount);

      await accountsService.deleteAccount("user-1", "01000001");

      expect(mockedRepo.deleteAccount).toHaveBeenCalledWith("01000001");
    });

    it("throws 404 when the account does not exist", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue(null);

      await expect(
        accountsService.deleteAccount("user-1", "01000001"),
      ).rejects.toThrow(new AppError(404, "Account not found"));
    });

    it("throws 403 when the account belongs to a different user", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue({
        ...mockAccount,
        userId: "user-2",
      });

      await expect(
        accountsService.deleteAccount("user-1", "01000001"),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });

    it("throws 409 when the account has existing transactions", async () => {
      mockedRepo.findAccountByNumber.mockResolvedValue(mockAccount);
      mockedRepo.accountHasTransactions.mockResolvedValue(true);

      await expect(
        accountsService.deleteAccount("user-1", "01000001"),
      ).rejects.toThrow(new AppError(409, "Account has existing transactions"));
    });
  });
});
