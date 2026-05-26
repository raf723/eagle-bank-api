import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import * as usersRepository from "../repositories/users.repository";
import { LoginInput } from "../types/schemas";
import { AppError } from "../middleware/errorHandler";

export async function login(data: LoginInput): Promise<{ token: string }> {
  const user = await usersRepository.findUserByEmail(data.email);
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const passwordMatch = await bcrypt.compare(data.password, user.passwordHash);
  if (!passwordMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET as string,
    { expiresIn: "24h" },
  );

  return { token };
}
