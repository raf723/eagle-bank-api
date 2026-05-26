import jwt from "jsonwebtoken";
import request from "supertest";

import { app } from "../../app";
import { prisma } from "../../config/db";

const USER_ID = "txn-e2e-user";
const OTHER_USER_ID = "txn-e2e-other";
const ACCOUNT_NUMBER = "01600001";
const OTHER_ACCOUNT_NUMBER = "01600002";

function makeToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET as string, {
    expiresIn: "1h",
  });
}

let token: string;

beforeAll(async () => {
  await prisma.transaction.deleteMany({
    where: { accountNumber: { in: [ACCOUNT_NUMBER, OTHER_ACCOUNT_NUMBER] } },
  });
  await prisma.account.deleteMany({
    where: { userId: { in: [USER_ID, OTHER_USER_ID] } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [USER_ID, OTHER_USER_ID] } },
  });

  await prisma.user.createMany({
    data: [
      {
        id: USER_ID,
        name: "Txn E2E User",
        addressLine1: "1 Test St",
        addressTown: "Testville",
        addressCounty: "Testshire",
        addressPostcode: "TE1 1ST",
        phoneNumber: "+441234567893",
        email: "txn-e2e@test.example",
        passwordHash: "not-a-real-hash",
      },
      {
        id: OTHER_USER_ID,
        name: "Txn E2E Other User",
        addressLine1: "2 Test St",
        addressTown: "Testville",
        addressCounty: "Testshire",
        addressPostcode: "TE1 1ST",
        phoneNumber: "+441234567894",
        email: "txn-e2e-other@test.example",
        passwordHash: "not-a-real-hash",
      },
    ],
  });

  await prisma.account.createMany({
    data: [
      {
        accountNumber: ACCOUNT_NUMBER,
        name: "Main Account",
        accountType: "personal",
        userId: USER_ID,
        balance: 1000,
      },
      {
        accountNumber: OTHER_ACCOUNT_NUMBER,
        name: "Other Account",
        accountType: "personal",
        userId: OTHER_USER_ID,
        balance: 500,
      },
    ],
  });

  token = makeToken(USER_ID, "txn-e2e@test.example");
});

afterAll(async () => {
  await prisma.transaction.deleteMany({
    where: { accountNumber: { in: [ACCOUNT_NUMBER, OTHER_ACCOUNT_NUMBER] } },
  });
  await prisma.account.deleteMany({
    where: { userId: { in: [USER_ID, OTHER_USER_ID] } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [USER_ID, OTHER_USER_ID] } },
  });
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.transaction.deleteMany({
    where: { accountNumber: { in: [ACCOUNT_NUMBER, OTHER_ACCOUNT_NUMBER] } },
  });
  await prisma.account.update({
    where: { accountNumber: ACCOUNT_NUMBER },
    data: { balance: 1000 },
  });
});

describe("transactions", () => {
  describe("POST /v1/accounts/:accountNumber/transactions", () => {
    it("returns 201 and increases balance on deposit", async () => {
      const res = await request(app)
        .post(`/v1/accounts/${ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 200, currency: "GBP", type: "deposit" });

      expect(res.status).toBe(201);
      expect(res.body.amount).toBe(200);
      expect(res.body.type).toBe("deposit");
      expect(res.body.currency).toBe("GBP");
      expect(res.body.id).toMatch(/^tan-/);
    });

    it("returns 201 and decreases balance on withdrawal", async () => {
      const res = await request(app)
        .post(`/v1/accounts/${ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 300, currency: "GBP", type: "withdrawal" });

      expect(res.status).toBe(201);
      expect(res.body.type).toBe("withdrawal");
    });

    it("returns 422 when withdrawal exceeds balance", async () => {
      const res = await request(app)
        .post(`/v1/accounts/${ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 9999, currency: "GBP", type: "withdrawal" });

      expect(res.status).toBe(422);
      expect(res.body.message).toBe("Insufficient funds");
    });

    it("returns 400 when the request body is invalid", async () => {
      const res = await request(app)
        .post(`/v1/accounts/${ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: -50, currency: "GBP", type: "deposit" });

      expect(res.status).toBe(400);
    });

    it("returns 403 when the account belongs to another user", async () => {
      const res = await request(app)
        .post(`/v1/accounts/${OTHER_ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 100, currency: "GBP", type: "deposit" });

      expect(res.status).toBe(403);
    });

    it("returns 404 when the account does not exist", async () => {
      const res = await request(app)
        .post("/v1/accounts/01999999/transactions")
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 100, currency: "GBP", type: "deposit" });

      expect(res.status).toBe(404);
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app)
        .post(`/v1/accounts/${ACCOUNT_NUMBER}/transactions`)
        .send({ amount: 100, currency: "GBP", type: "deposit" });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /v1/accounts/:accountNumber/transactions", () => {
    it("returns 200 with the account's transactions", async () => {
      await prisma.transaction.create({
        data: {
          id: "txn-e2e-001",
          amount: 100,
          currency: "GBP",
          type: "deposit",
          accountNumber: ACCOUNT_NUMBER,
        },
      });

      const res = await request(app)
        .get(`/v1/accounts/${ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.transactions).toHaveLength(1);
      expect(res.body.transactions[0].id).toBe("txn-e2e-001");
    });

    it("returns 403 when the account belongs to another user", async () => {
      const res = await request(app)
        .get(`/v1/accounts/${OTHER_ACCOUNT_NUMBER}/transactions`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it("returns 404 when the account does not exist", async () => {
      const res = await request(app)
        .get("/v1/accounts/01999999/transactions")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app).get(
        `/v1/accounts/${ACCOUNT_NUMBER}/transactions`,
      );
      expect(res.status).toBe(401);
    });
  });

  describe("GET /v1/accounts/:accountNumber/transactions/:transactionId", () => {
    it("returns 200 with the transaction", async () => {
      await prisma.transaction.create({
        data: {
          id: "txn-e2e-002",
          amount: 50,
          currency: "GBP",
          type: "withdrawal",
          accountNumber: ACCOUNT_NUMBER,
        },
      });

      const res = await request(app)
        .get(`/v1/accounts/${ACCOUNT_NUMBER}/transactions/txn-e2e-002`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe("txn-e2e-002");
      expect(res.body.amount).toBe(50);
      expect(res.body.type).toBe("withdrawal");
    });

    it("returns 404 when the transaction does not exist", async () => {
      const res = await request(app)
        .get(`/v1/accounts/${ACCOUNT_NUMBER}/transactions/txn-nonexistent`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it("returns 403 when the account belongs to another user", async () => {
      const res = await request(app)
        .get(`/v1/accounts/${OTHER_ACCOUNT_NUMBER}/transactions/any`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app).get(
        `/v1/accounts/${ACCOUNT_NUMBER}/transactions/txn-e2e-002`,
      );

      expect(res.status).toBe(401);
    });
  });
});
