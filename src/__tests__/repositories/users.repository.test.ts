import { prisma } from "../../config/db";
import * as repo from "../../repositories/users.repository";

const USER_ID = "users-repo-test-user";
const OTHER_USER_ID = "users-repo-test-user-2";

const baseUserData = {
  name: "Repo Test User",
  address: {
    line1: "1 Test St",
    town: "Testville",
    county: "Testshire",
    postcode: "TE1 1ST",
  },
  phoneNumber: "+441234567890",
  email: "users-repo@test.example",
  password: "password123",
  passwordHash: "not-a-real-hash",
};

beforeAll(async () => {
  await prisma.account.deleteMany({ where: { userId: { in: [USER_ID, OTHER_USER_ID] } } });
  await prisma.user.deleteMany({ where: { id: { in: [USER_ID, OTHER_USER_ID] } } });
});

afterAll(async () => {
  await prisma.account.deleteMany({ where: { userId: { in: [USER_ID, OTHER_USER_ID] } } });
  await prisma.user.deleteMany({ where: { id: { in: [USER_ID, OTHER_USER_ID] } } });
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.account.deleteMany({ where: { userId: { in: [USER_ID, OTHER_USER_ID] } } });
  await prisma.user.deleteMany({ where: { id: { in: [USER_ID, OTHER_USER_ID] } } });
});

describe("usersRepository", () => {
  describe("createUser", () => {
    it("creates and returns a user with correct fields", async () => {
      const result = await repo.createUser({ ...baseUserData, id: USER_ID });

      expect(result.id).toBe(USER_ID);
      expect(result.name).toBe("Repo Test User");
      expect(result.email).toBe("users-repo@test.example");
      expect(result.addressLine1).toBe("1 Test St");
      expect(result.passwordHash).toBe("not-a-real-hash");
    });
  });

  describe("findUserById", () => {
    it("returns the user when it exists", async () => {
      await prisma.user.create({
        data: {
          id: USER_ID,
          name: "Repo Test User",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567890",
          email: "users-repo@test.example",
          passwordHash: "not-a-real-hash",
        },
      });

      const result = await repo.findUserById(USER_ID);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(USER_ID);
    });

    it("returns null when the user does not exist", async () => {
      const result = await repo.findUserById("nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("findUserByEmail", () => {
    it("returns the user when found by email", async () => {
      await prisma.user.create({
        data: {
          id: USER_ID,
          name: "Repo Test User",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567890",
          email: "users-repo@test.example",
          passwordHash: "not-a-real-hash",
        },
      });

      const result = await repo.findUserByEmail("users-repo@test.example");

      expect(result).not.toBeNull();
      expect(result!.id).toBe(USER_ID);
    });

    it("returns null when no user has that email", async () => {
      const result = await repo.findUserByEmail("nobody@test.example");
      expect(result).toBeNull();
    });
  });

  describe("updateUser", () => {
    it("updates and persists the user fields", async () => {
      await prisma.user.create({
        data: {
          id: USER_ID,
          name: "Old Name",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567890",
          email: "users-repo@test.example",
          passwordHash: "not-a-real-hash",
        },
      });

      const result = await repo.updateUser(USER_ID, { name: "New Name" });

      expect(result.name).toBe("New Name");

      const persisted = await prisma.user.findUnique({ where: { id: USER_ID } });
      expect(persisted!.name).toBe("New Name");
    });
  });

  describe("deleteUser", () => {
    it("removes the user from the database", async () => {
      await prisma.user.create({
        data: {
          id: USER_ID,
          name: "To Delete",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567890",
          email: "users-repo@test.example",
          passwordHash: "not-a-real-hash",
        },
      });

      await repo.deleteUser(USER_ID);

      const result = await prisma.user.findUnique({ where: { id: USER_ID } });
      expect(result).toBeNull();
    });
  });

  describe("userHasAccounts", () => {
    it("returns false when the user has no accounts", async () => {
      await prisma.user.create({
        data: {
          id: USER_ID,
          name: "No Accounts",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567890",
          email: "users-repo@test.example",
          passwordHash: "not-a-real-hash",
        },
      });

      const result = await repo.userHasAccounts(USER_ID);
      expect(result).toBe(false);
    });

    it("returns true when the user has at least one account", async () => {
      await prisma.user.create({
        data: {
          id: USER_ID,
          name: "Has Accounts",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567890",
          email: "users-repo@test.example",
          passwordHash: "not-a-real-hash",
        },
      });
      await prisma.account.create({
        data: { accountNumber: "01900001", name: "Acc", accountType: "personal", userId: USER_ID },
      });

      const result = await repo.userHasAccounts(USER_ID);
      expect(result).toBe(true);
    });
  });
});
