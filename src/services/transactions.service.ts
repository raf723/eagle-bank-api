import crypto from "crypto";

import * as transactionsRepository from "../repositories/transactions.repository";
import * as accountsRepository from "../repositories/accounts.repository";
import { AppError } from "../middleware/errorHandler";
import { CreateTransactionInput } from "../types/schemas";

function isBalanceConstraintViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message: unknown }).message === "string" &&
    (err as { message: string }).message.includes("Account_balance_non_negative")
  );
}

export async function createTransaction(
  userId: string,
  accountNumber: string,
  data: CreateTransactionInput,
) {
  const account = await accountsRepository.findAccountByNumber(accountNumber);
  if (!account) throw new AppError(404, "Account not found");

  if (account.userId !== userId) throw new AppError(403, "Access forbidden");

  const id = `tan-${crypto.randomBytes(4).toString("hex")}`;

  try {
    return await transactionsRepository.createTransactionAtomic({
      ...data,
      id,
      accountNumber,
    });
  } catch (err) {
    if (isBalanceConstraintViolation(err)) {
      throw new AppError(422, "Insufficient funds");
    }
    throw err;
  }
}

export async function listTransactions(userId: string, accountNumber: string) {
  const account = await accountsRepository.findAccountByNumber(accountNumber);
  if (!account) throw new AppError(404, "Account not found");

  if (account.userId !== userId) throw new AppError(403, "Access forbidden");

  return transactionsRepository.listTransactionsByAccountNumber(accountNumber);
}

export async function getTransaction(
  userId: string,
  accountNumber: string,
  transactionId: string,
) {
  const account = await accountsRepository.findAccountByNumber(accountNumber);
  if (!account) throw new AppError(404, "Account not found");

  if (account.userId !== userId) throw new AppError(403, "Access forbidden");

  const transaction =
    await transactionsRepository.findTransactionById(transactionId);
  if (!transaction || transaction.accountNumber !== accountNumber) {
    throw new AppError(404, "Transaction not found");
  }

  return transaction;
}
