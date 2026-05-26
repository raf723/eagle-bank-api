import bcrypt from "bcrypt";
import crypto from "crypto";

import * as usersRepository from "../repositories/users.repository";
import { AppError } from "../middleware/errorHandler";
import { CreateUserInput, UpdateUserInput } from "../types/schemas";

export async function createUser(data: CreateUserInput) {
  const rounds = parseInt(process.env.BCRYPT_ROUNDS ?? "10", 10);
  const passwordHash = await bcrypt.hash(data.password, rounds);
  const id = `usr-${crypto.randomBytes(8).toString("hex")}`;
  return usersRepository.createUser({ ...data, passwordHash, id });
}

export async function getUser(requesterId: string, userId: string) {
  const user = await usersRepository.findUserById(userId);
  if (!user) throw new AppError(404, "User not found");

  if (user.id !== requesterId) throw new AppError(403, "Access forbidden");

  return user;
}

export async function updateUser(
  requesterId: string,
  userId: string,
  data: UpdateUserInput,
) {
  const user = await usersRepository.findUserById(userId);
  if (!user) throw new AppError(404, "User not found");

  if (user.id !== requesterId) throw new AppError(403, "Access forbidden");

  return usersRepository.updateUser(userId, data);
}

export async function deleteUser(requesterId: string, userId: string) {
  const user = await usersRepository.findUserById(userId);
  if (!user) throw new AppError(404, "User not found");

  if (user.id !== requesterId) throw new AppError(403, "Access forbidden");

  const hasAccounts = await usersRepository.userHasAccounts(userId);
  if (hasAccounts) throw new AppError(409, "User has existing bank accounts");

  await usersRepository.deleteUser(userId);
}
