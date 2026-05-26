import * as transactionsService from "../../services/transactions.service";
import * as accountsRepository from "../../repositories/accounts.repository";
import * as transactionsRepository from "../../repositories/transactions.repository";
import { AppError } from "../../middleware/errorHandler";

jest.mock("../../repositories/accounts.repository");
jest.mock("../../repositories/transactions.repository");

const mockedAccountsRepo = jest.mocked(accountsRepository);
const mockedTransactionsRepo = jest.mocked(transactionsRepository);

type Decimal = import("@prisma/client").Prisma.Decimal;

function makeAccount(balance: number, userId = "user-1") {
  return {
    accountNumber: "01000001",
    sortCode: "10-10-10",
    name: "Test Account",
    accountType: "personal",
    balance: balance as unknown as Decimal,
    currency: "GBP",
    userId,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

const mockTransaction = {
  id: "txn-001",
  amount: 100 as unknown as Decimal,
  currency: "GBP",
  type: "deposit",
  reference: null,
  accountNumber: "01000001",
  createdAt: new Date(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("transactionsService", () => {
  describe("createTransaction", () => {
    it("creates a transaction and returns it", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500));
      mockedTransactionsRepo.createTransactionAtomic.mockResolvedValue(mockTransaction);

      const result = await transactionsService.createTransaction(
        "user-1",
        "01000001",
        { amount: 100, currency: "GBP", type: "deposit" },
      );

      expect(mockedTransactionsRepo.createTransactionAtomic).toHaveBeenCalledTimes(1);
      const callArg = mockedTransactionsRepo.createTransactionAtomic.mock.calls[0][0];
      expect(callArg.accountNumber).toBe("01000001");
      expect(callArg.id).toMatch(/^tan-/);
      expect(result).toEqual(mockTransaction);
    });

    it("throws 422 when the DB check constraint is violated", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(50));
      mockedTransactionsRepo.createTransactionAtomic.mockRejectedValue(
        new Error('violates check constraint "Account_balance_non_negative"'),
      );

      await expect(
        transactionsService.createTransaction("user-1", "01000001", {
          amount: 100,
          currency: "GBP",
          type: "withdrawal",
        }),
      ).rejects.toThrow(new AppError(422, "Insufficient funds"));
    });

    it("throws 404 when the account does not exist", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(null);

      await expect(
        transactionsService.createTransaction("user-1", "01000001", {
          amount: 100,
          currency: "GBP",
          type: "deposit",
        }),
      ).rejects.toThrow(new AppError(404, "Account not found"));
    });

    it("throws 403 when the account belongs to a different user", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(
        makeAccount(500, "user-2"),
      );

      await expect(
        transactionsService.createTransaction("user-1", "01000001", {
          amount: 100,
          currency: "GBP",
          type: "deposit",
        }),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });

    it("rethrows unexpected repository errors", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500));
      mockedTransactionsRepo.createTransactionAtomic.mockRejectedValue(
        new Error("DB connection lost"),
      );

      await expect(
        transactionsService.createTransaction("user-1", "01000001", {
          amount: 100,
          currency: "GBP",
          type: "deposit",
        }),
      ).rejects.toThrow("DB connection lost");
    });
  });

  describe("listTransactions", () => {
    it("returns transactions for the account", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500));
      mockedTransactionsRepo.listTransactionsByAccountNumber.mockResolvedValue([mockTransaction]);

      const result = await transactionsService.listTransactions("user-1", "01000001");

      expect(mockedTransactionsRepo.listTransactionsByAccountNumber).toHaveBeenCalledWith("01000001");
      expect(result).toEqual([mockTransaction]);
    });

    it("throws 404 when the account does not exist", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(null);

      await expect(
        transactionsService.listTransactions("user-1", "01000001"),
      ).rejects.toThrow(new AppError(404, "Account not found"));
    });

    it("throws 403 when the account belongs to a different user", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500, "user-2"));

      await expect(
        transactionsService.listTransactions("user-1", "01000001"),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });
  });

  describe("getTransaction", () => {
    it("returns the transaction when it belongs to the account", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500));
      mockedTransactionsRepo.findTransactionById.mockResolvedValue(mockTransaction);

      const result = await transactionsService.getTransaction("user-1", "01000001", "txn-001");

      expect(result).toEqual(mockTransaction);
    });

    it("throws 404 when the account does not exist", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(null);

      await expect(
        transactionsService.getTransaction("user-1", "01000001", "txn-001"),
      ).rejects.toThrow(new AppError(404, "Account not found"));
    });

    it("throws 403 when the account belongs to a different user", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500, "user-2"));

      await expect(
        transactionsService.getTransaction("user-1", "01000001", "txn-001"),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });

    it("throws 404 when the transaction does not exist", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500));
      mockedTransactionsRepo.findTransactionById.mockResolvedValue(null);

      await expect(
        transactionsService.getTransaction("user-1", "01000001", "txn-missing"),
      ).rejects.toThrow(new AppError(404, "Transaction not found"));
    });

    it("throws 404 when the transaction belongs to a different account", async () => {
      mockedAccountsRepo.findAccountByNumber.mockResolvedValue(makeAccount(500));
      mockedTransactionsRepo.findTransactionById.mockResolvedValue({
        ...mockTransaction,
        accountNumber: "01999999",
      });

      await expect(
        transactionsService.getTransaction("user-1", "01000001", "txn-001"),
      ).rejects.toThrow(new AppError(404, "Transaction not found"));
    });
  });
});
