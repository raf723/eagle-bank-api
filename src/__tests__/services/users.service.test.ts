import bcrypt from "bcrypt";

import * as usersService from "../../services/users.service";
import * as usersRepository from "../../repositories/users.repository";
import { AppError } from "../../middleware/errorHandler";

jest.mock("../../repositories/users.repository");
jest.mock("bcrypt");

const mockedRepo = jest.mocked(usersRepository);
const mockedBcrypt = jest.mocked(bcrypt);

const mockUser = {
  id: "user-1",
  name: "Test User",
  addressLine1: "1 Test St",
  addressLine2: null,
  addressLine3: null,
  addressTown: "Testville",
  addressCounty: "Testshire",
  addressPostcode: "TE1 1ST",
  phoneNumber: "+441234567890",
  email: "test@example.com",
  passwordHash: "hashed-password",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const createUserInput = {
  name: "Test User",
  address: {
    line1: "1 Test St",
    town: "Testville",
    county: "Testshire",
    postcode: "TE1 1ST",
  },
  phoneNumber: "+441234567890",
  email: "test@example.com",
  password: "password123",
};

beforeEach(() => {
  jest.clearAllMocks();
  process.env.BCRYPT_ROUNDS = "10";
});

describe("usersService", () => {
  describe("createUser", () => {
    it("hashes the password and delegates to the repository", async () => {
      mockedBcrypt.hash.mockResolvedValue("hashed-password" as never);
      mockedRepo.createUser.mockResolvedValue(mockUser);

      const result = await usersService.createUser(createUserInput);

      expect(mockedBcrypt.hash).toHaveBeenCalledWith("password123", 10);
      const callArg = mockedRepo.createUser.mock.calls[0][0];
      expect(callArg.passwordHash).toBe("hashed-password");
      expect(callArg.id).toMatch(/^usr-[0-9a-f]{16}$/);
      expect(result).toEqual(mockUser);
    });
  });

  describe("getUser", () => {
    it("returns the user when the requester is the same user", async () => {
      mockedRepo.findUserById.mockResolvedValue(mockUser);

      const result = await usersService.getUser("user-1", "user-1");

      expect(result).toEqual(mockUser);
    });

    it("throws 404 when the user does not exist", async () => {
      mockedRepo.findUserById.mockResolvedValue(null);

      await expect(usersService.getUser("user-1", "user-1")).rejects.toThrow(
        new AppError(404, "User not found"),
      );
    });

    it("throws 403 when the requester is a different user", async () => {
      mockedRepo.findUserById.mockResolvedValue(mockUser);

      await expect(usersService.getUser("user-2", "user-1")).rejects.toThrow(
        new AppError(403, "Access forbidden"),
      );
    });
  });

  describe("updateUser", () => {
    it("updates and returns the user when ownership is valid", async () => {
      const updated = { ...mockUser, name: "New Name" };
      mockedRepo.findUserById.mockResolvedValue(mockUser);
      mockedRepo.updateUser.mockResolvedValue(updated);

      const result = await usersService.updateUser("user-1", "user-1", {
        name: "New Name",
      });

      expect(mockedRepo.updateUser).toHaveBeenCalledWith("user-1", {
        name: "New Name",
      });
      expect(result).toEqual(updated);
    });

    it("throws 404 when the user does not exist", async () => {
      mockedRepo.findUserById.mockResolvedValue(null);

      await expect(
        usersService.updateUser("user-1", "user-1", { name: "X" }),
      ).rejects.toThrow(new AppError(404, "User not found"));
    });

    it("throws 403 when the requester is a different user", async () => {
      mockedRepo.findUserById.mockResolvedValue(mockUser);

      await expect(
        usersService.updateUser("user-2", "user-1", { name: "X" }),
      ).rejects.toThrow(new AppError(403, "Access forbidden"));
    });
  });

  describe("deleteUser", () => {
    it("deletes the user when ownership is valid and no accounts exist", async () => {
      mockedRepo.findUserById.mockResolvedValue(mockUser);
      mockedRepo.userHasAccounts.mockResolvedValue(false);
      mockedRepo.deleteUser.mockResolvedValue(mockUser);

      await usersService.deleteUser("user-1", "user-1");

      expect(mockedRepo.deleteUser).toHaveBeenCalledWith("user-1");
    });

    it("throws 404 when the user does not exist", async () => {
      mockedRepo.findUserById.mockResolvedValue(null);

      await expect(usersService.deleteUser("user-1", "user-1")).rejects.toThrow(
        new AppError(404, "User not found"),
      );
    });

    it("throws 403 when the requester is a different user", async () => {
      mockedRepo.findUserById.mockResolvedValue(mockUser);

      await expect(usersService.deleteUser("user-2", "user-1")).rejects.toThrow(
        new AppError(403, "Access forbidden"),
      );
    });

    it("throws 409 when the user has existing accounts", async () => {
      mockedRepo.findUserById.mockResolvedValue(mockUser);
      mockedRepo.userHasAccounts.mockResolvedValue(true);

      await expect(usersService.deleteUser("user-1", "user-1")).rejects.toThrow(
        new AppError(409, "User has existing bank accounts"),
      );
    });
  });
});
