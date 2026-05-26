import crypto from "crypto";
import * as accountsRepository from "../repositories/accounts.repository";
import { AppError } from "../middleware/errorHandler";
import { CreateAccountInput, UpdateAccountInput } from "../types/schemas";

function generateAccountNumber(): string {
  const digits = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  return `01${digits}`;
}

export async function createAccount(userId: string, data: CreateAccountInput) {
  const accountNumber = generateAccountNumber();
  return accountsRepository.createAccount({ ...data, accountNumber, userId });
}

export async function listAccounts(userId: string) {
  return accountsRepository.listAccountsByUserId(userId);
}

export async function getAccount(userId: string, accountNumber: string) {
  const account = await accountsRepository.findAccountByNumber(accountNumber);
  if (!account) throw new AppError(404, "Account not found");

  if (account.userId !== userId) throw new AppError(403, "Access forbidden");

  return account;
}

export async function updateAccount(
  userId: string,
  accountNumber: string,
  data: UpdateAccountInput,
) {
  const account = await accountsRepository.findAccountByNumber(accountNumber);
  if (!account) throw new AppError(404, "Account not found");

  if (account.userId !== userId) throw new AppError(403, "Access forbidden");

  return accountsRepository.updateAccount(accountNumber, data);
}

export async function deleteAccount(userId: string, accountNumber: string) {
  const account = await accountsRepository.findAccountByNumber(accountNumber);
  if (!account) throw new AppError(404, "Account not found");

  if (account.userId !== userId) throw new AppError(403, "Access forbidden");

  const hasTransactions =
    await accountsRepository.accountHasTransactions(accountNumber);
  if (hasTransactions)
    throw new AppError(409, "Account has existing transactions");

  await accountsRepository.deleteAccount(accountNumber);
}
