import jwt from "jsonwebtoken";
import request from "supertest";

import { app } from "../../app";
import { prisma } from "../../config/db";

const USER_ID = "users-e2e-user";
const OTHER_USER_ID = "users-e2e-other";

function makeToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET as string, {
    expiresIn: "1h",
  });
}

const baseUser = {
  name: "Users E2E User",
  address: {
    line1: "1 Test St",
    town: "Testville",
    county: "Testshire",
    postcode: "TE1 1ST",
  },
  phoneNumber: "+441234567890",
  email: "users-e2e@test.example",
  password: "password123",
};

let token: string;
let otherToken: string;

beforeAll(async () => {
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
        name: "Users E2E User",
        addressLine1: "1 Test St",
        addressTown: "Testville",
        addressCounty: "Testshire",
        addressPostcode: "TE1 1ST",
        phoneNumber: "+441234567890",
        email: "users-e2e@test.example",
        passwordHash: "not-a-real-hash",
      },
      {
        id: OTHER_USER_ID,
        name: "Other Users E2E User",
        addressLine1: "2 Test St",
        addressTown: "Testville",
        addressCounty: "Testshire",
        addressPostcode: "TE1 1ST",
        phoneNumber: "+441234567891",
        email: "users-e2e-other@test.example",
        passwordHash: "not-a-real-hash",
      },
    ],
  });

  token = makeToken(USER_ID, "users-e2e@test.example");
  otherToken = makeToken(OTHER_USER_ID, "users-e2e-other@test.example");
});

afterAll(async () => {
  await prisma.account.deleteMany({
    where: { userId: { in: [USER_ID, OTHER_USER_ID] } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [USER_ID, OTHER_USER_ID] } },
  });
  await prisma.$disconnect();
});

describe("users", () => {
  describe("POST /v1/users", () => {
    const NEW_USER_EMAIL = "users-e2e-new@test.example";

    afterEach(async () => {
      await prisma.user.deleteMany({ where: { email: NEW_USER_EMAIL } });
    });

    it("returns 201 with the created user", async () => {
      const res = await request(app)
        .post("/v1/users")
        .send({ ...baseUser, email: NEW_USER_EMAIL });

      expect(res.status).toBe(201);
      expect(res.body.email).toBe(NEW_USER_EMAIL);
      expect(res.body.name).toBe("Users E2E User");
      expect(res.body).not.toHaveProperty("passwordHash");
      expect(res.body.id).toBeDefined();
    });

    it("returns 400 when email is already in use", async () => {
      await request(app)
        .post("/v1/users")
        .send({ ...baseUser, email: NEW_USER_EMAIL });

      const res = await request(app)
        .post("/v1/users")
        .send({ ...baseUser, email: NEW_USER_EMAIL });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Email address is already in use");
    });

    it("returns 400 when the request body is invalid", async () => {
      const res = await request(app)
        .post("/v1/users")
        .send({ name: "Missing fields" });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /v1/users/:userId", () => {
    it("returns 200 with the user", async () => {
      const res = await request(app)
        .get(`/v1/users/${USER_ID}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(USER_ID);
      expect(res.body.email).toBe("users-e2e@test.example");
      expect(res.body).not.toHaveProperty("passwordHash");
    });

    it("returns 403 when requesting another user's profile", async () => {
      const res = await request(app)
        .get(`/v1/users/${OTHER_USER_ID}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it("returns 404 when the user does not exist", async () => {
      const res = await request(app)
        .get("/v1/users/nonexistent-id")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app).get(`/v1/users/${USER_ID}`);
      expect(res.status).toBe(401);
    });
  });

  describe("PATCH /v1/users/:userId", () => {
    it("returns 200 with the updated user", async () => {
      const res = await request(app)
        .patch(`/v1/users/${USER_ID}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Updated Name" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated Name");
    });

    it("returns 400 when updating to an email already in use", async () => {
      const res = await request(app)
        .patch(`/v1/users/${USER_ID}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ email: "users-e2e-other@test.example" });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Email address is already in use");
    });

    it("returns 403 when updating another user's profile", async () => {
      const res = await request(app)
        .patch(`/v1/users/${OTHER_USER_ID}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Stolen Name" });

      expect(res.status).toBe(403);
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app)
        .patch(`/v1/users/${USER_ID}`)
        .send({ name: "X" });

      expect(res.status).toBe(401);
    });
  });

  describe("DELETE /v1/users/:userId", () => {
    it("returns 204 and removes the user", async () => {
      const tempId = "users-e2e-temp-delete";
      await prisma.user.create({
        data: {
          id: tempId,
          name: "Temp",
          addressLine1: "1 Test St",
          addressTown: "Testville",
          addressCounty: "Testshire",
          addressPostcode: "TE1 1ST",
          phoneNumber: "+441234567892",
          email: "users-e2e-temp@test.example",
          passwordHash: "hash",
        },
      });
      const tempToken = makeToken(tempId, "users-e2e-temp@test.example");

      const res = await request(app)
        .delete(`/v1/users/${tempId}`)
        .set("Authorization", `Bearer ${tempToken}`);

      expect(res.status).toBe(204);

      const gone = await prisma.user.findUnique({ where: { id: tempId } });
      expect(gone).toBeNull();
    });

    it("returns 409 when the user has existing accounts", async () => {
      await prisma.account.create({
        data: {
          accountNumber: "01700001",
          name: "Blocking Account",
          accountType: "personal",
          userId: USER_ID,
        },
      });

      const res = await request(app)
        .delete(`/v1/users/${USER_ID}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(409);

      await prisma.account.deleteMany({ where: { userId: USER_ID } });
    });

    it("returns 403 when deleting another user", async () => {
      const res = await request(app)
        .delete(`/v1/users/${OTHER_USER_ID}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it("returns 401 when no token is provided", async () => {
      const res = await request(app).delete(`/v1/users/${USER_ID}`);
      expect(res.status).toBe(401);
    });
  });
});
