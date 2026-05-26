import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import request from "supertest";

import { app } from "../../app";
import { prisma } from "../../config/db";

const USER_ID = "e2e-test-user";
const OTHER_USER_ID = "e2e-test-user-other";

function makeToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET as string, {
    expiresIn: "1h",
  });
}

let token: string;

beforeAll(async () => {
  await prisma.transaction.deleteMany({ where: { account: { userId: { in: [USER_ID, OTHER_USER_ID] } } } });
  await prisma.account.deleteMany({ where: { userId: { in: [USER_ID, OTHER_USER_ID] } } });
  await prisma.user.deleteMany({
    where: { id: { in: [USER_ID, OTHER_USER_ID] } },
  });

  const passwordHash = await bcrypt.hash("password123", 10);

  await prisma.user.createMany({
    data: [
      {
        id: USER_ID,
        name: "E2E User",
        addressLine1: "1 Test St",
        addressTown: "Testville",
        addressCounty: "Testshire",
        addressPostcode: "TE1 1ST",
        phoneNumber: "+441234567890",
        email: "e2e@test.example",
        passwordHash,
      },
      {
        id: OTHER_USER_ID,
        name: "Other E2E User",
        addressLine1: "2 Test St",
        addressTown: "Testville",
        addressCounty: "Testshire",
        addressPostcode: "TE1 1ST",
        phoneNumber: "+441234567891",
        email: "e2e-other@test.example",
        passwordHash,
      },
    ],
  });

  token = makeToken(USER_ID, "e2e@test.example");
});

afterAll(async () => {
  await prisma.transaction.deleteMany({ where: { account: { userId: { in: [USER_ID, OTHER_USER_ID] } } } });
  await prisma.account.deleteMany({ where: { userId: { in: [USER_ID, OTHER_USER_ID] } } });
  await prisma.user.deleteMany({
    where: { id: { in: [USER_ID, OTHER_USER_ID] } },
  });
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.transaction.deleteMany({
    where: { account: { userId: { in: [USER_ID, OTHER_USER_ID] } } },
  });
  await prisma.account.deleteMany({
    where: { userId: { in: [USER_ID, OTHER_USER_ID] } },
  });
});

describe("accounts", () => {
  describe("POST /v1/accounts", () => {
    it("returns 201 with the created account", async () => {
      const res = await request(app)
        .post("/v1/accounts")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "My Account", accountType: "personal" });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe("My Account");
      expect(res.body.accountType).toBe("personal");
      expect(res.body.accountNumber).toMatch(/^01\d{6}$/);
      expect(res.body.balance).toBe(0);
      expect(res.body.currency).toBe("GBP");
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app)
        .post("/v1/accounts")
        .send({ name: "My Account", accountType: "personal" });

      expect(res.status).toBe(401);
    });

    it("returns 400 when the request body is invalid", async () => {
      const res = await request(app)
        .post("/v1/accounts")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "My Account", accountType: "INVALID" });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /v1/accounts", () => {
    it("returns 200 with the user's accounts", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000001",
          name: "Acc A",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const res = await request(app)
        .get("/v1/accounts")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.accounts).toHaveLength(1);
      expect(res.body.accounts[0].accountNumber).toBe("01000001");
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app).get("/v1/accounts");
      expect(res.status).toBe(401);
    });
  });

  describe("GET /v1/accounts/:accountNumber", () => {
    it("returns 200 with the account", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000002",
          name: "My Account",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const res = await request(app)
        .get("/v1/accounts/01000002")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.accountNumber).toBe("01000002");
    });

    it("returns 404 when the account does not exist", async () => {
      const res = await request(app)
        .get("/v1/accounts/01999999")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it("returns 403 when the account belongs to another user", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000003",
          name: "Other's Account",
          accountType: "personal",
          userId: OTHER_USER_ID,
        },
      });

      const res = await request(app)
        .get("/v1/accounts/01000003")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });

  describe("PATCH /v1/accounts/:accountNumber", () => {
    it("returns 200 with the updated account", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000004",
          name: "Old Name",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const res = await request(app)
        .patch("/v1/accounts/01000004")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "New Name" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("New Name");
    });

    it("returns 403 when the account belongs to another user", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000005",
          name: "Other's Account",
          accountType: "personal",
          userId: OTHER_USER_ID,
        },
      });

      const res = await request(app)
        .patch("/v1/accounts/01000005")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Stolen Name" });

      expect(res.status).toBe(403);
    });
  });

  describe("DELETE /v1/accounts/:accountNumber", () => {
    it("returns 204 and removes the account", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000006",
          name: "To Delete",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const res = await request(app)
        .delete("/v1/accounts/01000006")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(204);

      const gone = await prisma.account.findUnique({
        where: { accountNumber: "01000006" },
      });
      expect(gone).toBeNull();
    });

    it("returns 409 when the account has transactions", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01000007",
          name: "Has Txns",
          accountType: "personal",
          userId: USER_ID,
        },
      });
      await prisma.transaction.create({
        data: {
          id: "e2e-txn-001",
          amount: 50,
          currency: "GBP",
          type: "deposit",
          accountNumber: "01000007",
        },
      });

      const res = await request(app)
        .delete("/v1/accounts/01000007")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(409);
    });
  });
});
