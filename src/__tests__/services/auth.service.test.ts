import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import * as authService from "../../services/auth.service";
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

beforeEach(() => {
  jest.clearAllMocks();
  process.env.JWT_SECRET = "test-secret";
});

describe("authService", () => {
  describe("login", () => {
    it("returns a signed JWT token on successful login", async () => {
      mockedRepo.findUserByEmail.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockResolvedValue(true as never);

      const result = await authService.login({
        email: "test@example.com",
        password: "correct-password",
      });

      expect(result).toHaveProperty("token");

      const decoded = jwt.verify(result.token, "test-secret") as {
        userId: string;
        email: string;
      };
      expect(decoded.userId).toBe("user-1");
      expect(decoded.email).toBe("test@example.com");
    });

    it("throws 401 when the user does not exist", async () => {
      mockedRepo.findUserByEmail.mockResolvedValue(null);

      await expect(
        authService.login({ email: "nobody@example.com", password: "any" }),
      ).rejects.toThrow(new AppError(401, "Invalid email or password"));

      expect(mockedBcrypt.compare).not.toHaveBeenCalled();
    });

    it("throws 401 when the password is incorrect", async () => {
      mockedRepo.findUserByEmail.mockResolvedValue(mockUser);
      mockedBcrypt.compare.mockResolvedValue(false as never);

      await expect(
        authService.login({ email: "test@example.com", password: "wrong" }),
      ).rejects.toThrow(new AppError(401, "Invalid email or password"));
    });
  });
});
