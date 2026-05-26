import { prisma } from "../../config/db";
import * as repo from "../../repositories/accounts.repository";

const USER_ID = "test-integration-user";

const testUser = {
  id: USER_ID,
  name: "Integration Test User",
  addressLine1: "1 Test Street",
  addressTown: "Testville",
  addressCounty: "Testshire",
  addressPostcode: "TE1 1ST",
  phoneNumber: "+441234567890",
  email: "integration@test.example",
  passwordHash: "not-a-real-hash",
};

beforeAll(async () => {
  await prisma.transaction.deleteMany({ where: { account: { userId: USER_ID } } });
  await prisma.account.deleteMany({ where: { userId: USER_ID } });
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  await prisma.user.create({ data: testUser });
});

afterAll(async () => {
  await prisma.transaction.deleteMany({ where: { account: { userId: USER_ID } } });
  await prisma.account.deleteMany({ where: { userId: USER_ID } });
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.transaction.deleteMany({ where: { account: { userId: USER_ID } } });
  await prisma.account.deleteMany({ where: { userId: USER_ID } });
});

describe("accountsRepository", () => {
  describe("createAccount", () => {
    it("creates and returns an account with correct fields", async () => {
      const result = await repo.createAccount({
        accountNumber: "01000001",
        name: "Test Account",
        accountType: "personal",
        userId: USER_ID,
      });

      expect(result.accountNumber).toBe("01000001");
      expect(result.name).toBe("Test Account");
      expect(result.userId).toBe(USER_ID);
      expect(result.sortCode).toBe("10-10-10");
      expect(result.currency).toBe("GBP");
    });
  });

  describe("findAccountByNumber", () => {
    it("returns the account when it exists", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000002",
          name: "Find Me",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const result = await repo.findAccountByNumber("01000002");

      expect(result).not.toBeNull();
      expect(result!.accountNumber).toBe("01000002");
    });

    it("returns null when the account does not exist", async () => {
      const result = await repo.findAccountByNumber("01999999");
      expect(result).toBeNull();
    });
  });

  describe("listAccountsByUserId", () => {
    it("returns all accounts belonging to the user", async () => {
      await prisma.account.createMany({
        data: [
          {
            accountNumber: "01000003",
            name: "Account A",
            accountType: "personal",
            userId: USER_ID,
          },
          {
            accountNumber: "01000004",
            name: "Account B",
            accountType: "personal",
            userId: USER_ID,
          },
        ],
      });

      const result = await repo.listAccountsByUserId(USER_ID);

      expect(result).toHaveLength(2);
      expect(result.map((a) => a.accountNumber).sort()).toEqual([
        "01000003",
        "01000004",
      ]);
    });

    it("returns an empty array when the user has no accounts", async () => {
      const result = await repo.listAccountsByUserId("nonexistent-user");
      expect(result).toEqual([]);
    });
  });

  describe("updateAccount", () => {
    it("updates and persists the account fields", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000005",
          name: "Old Name",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const result = await repo.updateAccount("01000005", { name: "New Name" });

      expect(result.name).toBe("New Name");

      const persisted = await prisma.account.findUnique({
        where: { accountNumber: "01000005" },
      });
      expect(persisted!.name).toBe("New Name");
    });
  });

  describe("deleteAccount", () => {
    it("removes the account from the database", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000006",
          name: "To Delete",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      await repo.deleteAccount("01000006");

      const result = await prisma.account.findUnique({
        where: { accountNumber: "01000006" },
      });
      expect(result).toBeNull();
    });
  });

  describe("accountHasTransactions", () => {
    it("returns false when the account has no transactions", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000007",
          name: "Empty",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const result = await repo.accountHasTransactions("01000007");
      expect(result).toBe(false);
    });

    it("returns true when the account has at least one transaction", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000008",
          name: "Has Transactions",
          accountType: "personal",
          userId: USER_ID,
        },
      });
      await prisma.transaction.create({
        data: {
          id: "txn-001",
          amount: 100,
          currency: "GBP",
          type: "deposit",
          accountNumber: "01000008",
        },
      });

      const result = await repo.accountHasTransactions("01000008");
      expect(result).toBe(true);
    });
  });
});
