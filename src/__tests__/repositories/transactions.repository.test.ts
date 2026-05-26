import { Prisma } from "@prisma/client";
import { prisma } from "../../config/db";
import * as repo from "../../repositories/transactions.repository";

const USER_ID = "txn-repo-test-user";
const ACCOUNT_NUMBER = "01800001";

beforeAll(async () => {
  await prisma.transaction.deleteMany({ where: { accountNumber: ACCOUNT_NUMBER } });
  await prisma.account.deleteMany({ where: { userId: USER_ID } });
  await prisma.user.deleteMany({ where: { id: USER_ID } });

  await prisma.user.create({
    data: {
      id: USER_ID,
      name: "Txn Repo Test User",
      addressLine1: "1 Test St",
      addressTown: "Testville",
      addressCounty: "Testshire",
      addressPostcode: "TE1 1ST",
      phoneNumber: "+441234567892",
      email: "txn-repo@test.example",
      passwordHash: "not-a-real-hash",
    },
  });

  await prisma.account.create({
    data: {
      accountNumber: ACCOUNT_NUMBER,
      name: "Txn Test Account",
      accountType: "personal",
      userId: USER_ID,
      balance: 1000,
    },
  });
});

afterAll(async () => {
  await prisma.transaction.deleteMany({ where: { accountNumber: ACCOUNT_NUMBER } });
  await prisma.account.deleteMany({ where: { userId: USER_ID } });
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.transaction.deleteMany({ where: { accountNumber: ACCOUNT_NUMBER } });
  await prisma.account.update({
    where: { accountNumber: ACCOUNT_NUMBER },
    data: { balance: 1000 },
  });
});

describe("transactionsRepository", () => {
  describe("createTransactionAtomic", () => {
    it("atomically creates a deposit and updates the account balance", async () => {
      const transaction = await repo.createTransactionAtomic({
        id: "txn-repo-001",
        amount: 200,
        currency: "GBP",
        type: "deposit",
        accountNumber: ACCOUNT_NUMBER,
      });

      expect(transaction.id).toBe("txn-repo-001");
      expect(transaction.type).toBe("deposit");

      const account = await prisma.account.findUnique({
        where: { accountNumber: ACCOUNT_NUMBER },
      });
      expect(parseFloat(account!.balance.toString())).toBe(1200);
    });

    it("atomically creates a withdrawal and updates the account balance", async () => {
      await repo.createTransactionAtomic({
        id: "txn-repo-002",
        amount: 300,
        currency: "GBP",
        type: "withdrawal",
        accountNumber: ACCOUNT_NUMBER,
      });

      const account = await prisma.account.findUnique({
        where: { accountNumber: ACCOUNT_NUMBER },
      });
      expect(parseFloat(account!.balance.toString())).toBe(700);
    });

    it("throws a Prisma P2004 error and does not update the balance when funds are insufficient", async () => {
      await expect(
        repo.createTransactionAtomic({
          id: "txn-repo-003",
          amount: 9999,
          currency: "GBP",
          type: "withdrawal",
          accountNumber: ACCOUNT_NUMBER,
        }),
      ).rejects.toBeInstanceOf(Prisma.PrismaClientUnknownRequestError);

      const account = await prisma.account.findUnique({
        where: { accountNumber: ACCOUNT_NUMBER },
      });
      expect(parseFloat(account!.balance.toString())).toBe(1000);
    });
  });

  describe("listTransactionsByAccountNumber", () => {
    it("returns transactions in descending createdAt order", async () => {
      await prisma.transaction.create({
        data: { id: "txn-repo-002", amount: 100, currency: "GBP", type: "deposit", accountNumber: ACCOUNT_NUMBER, createdAt: new Date("2024-01-01") },
      });
      await prisma.transaction.create({
        data: { id: "txn-repo-003", amount: 50, currency: "GBP", type: "withdrawal", accountNumber: ACCOUNT_NUMBER, createdAt: new Date("2024-01-02") },
      });

      const result = await repo.listTransactionsByAccountNumber(ACCOUNT_NUMBER);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe("txn-repo-003");
      expect(result[1].id).toBe("txn-repo-002");
    });

    it("returns an empty array when the account has no transactions", async () => {
      const result = await repo.listTransactionsByAccountNumber(ACCOUNT_NUMBER);
      expect(result).toEqual([]);
    });
  });

  describe("findTransactionById", () => {
    it("returns the transaction when it exists", async () => {
      await prisma.transaction.create({
        data: { id: "txn-repo-004", amount: 75, currency: "GBP", type: "deposit", accountNumber: ACCOUNT_NUMBER },
      });

      const result = await repo.findTransactionById("txn-repo-004");

      expect(result).not.toBeNull();
      expect(result!.id).toBe("txn-repo-004");
    });

    it("returns null when the transaction does not exist", async () => {
      const result = await repo.findTransactionById("txn-nonexistent");
      expect(result).toBeNull();
    });
  });
});
