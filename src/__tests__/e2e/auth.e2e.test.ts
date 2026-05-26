import bcrypt from "bcrypt";
import request from "supertest";

import { app } from "../../app";
import { prisma } from "../../config/db";

const USER_ID = "auth-e2e-user";

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { id: USER_ID } });

  const passwordHash = await bcrypt.hash("correct-password", 10);
  await prisma.user.create({
    data: {
      id: USER_ID,
      name: "Auth E2E User",
      addressLine1: "1 Test St",
      addressTown: "Testville",
      addressCounty: "Testshire",
      addressPostcode: "TE1 1ST",
      phoneNumber: "+441234567890",
      email: "auth-e2e@test.example",
      passwordHash,
    },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  await prisma.$disconnect();
});

describe("auth", () => {
  describe("POST /v1/auth/login", () => {
    it("returns 200 with a JWT token on valid credentials", async () => {
      const res = await request(app)
        .post("/v1/auth/login")
        .send({ email: "auth-e2e@test.example", password: "correct-password" });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("token");
      expect(typeof res.body.token).toBe("string");
    });

    it("returns 401 when the password is wrong", async () => {
      const res = await request(app)
        .post("/v1/auth/login")
        .send({ email: "auth-e2e@test.example", password: "wrong-password" });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe("Invalid email or password");
    });

    it("returns 401 when the user does not exist", async () => {
      const res = await request(app)
        .post("/v1/auth/login")
        .send({ email: "nobody@test.example", password: "any-password" });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe("Invalid email or password");
    });

    it("returns 400 when the request body is invalid", async () => {
      const res = await request(app)
        .post("/v1/auth/login")
        .send({ email: "not-an-email", password: "x" });

      expect(res.status).toBe(400);
    });
  });
});
