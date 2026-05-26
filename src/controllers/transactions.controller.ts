import { Request, Response, NextFunction } from "express";
import { Transaction } from "@prisma/client";

import * as transactionsService from "../services/transactions.service";

function toTransactionResponse(transaction: Transaction) {
  return {
    id: transaction.id,
    amount: parseFloat(transaction.amount.toString()),
    currency: transaction.currency,
    type: transaction.type,
    ...(transaction.reference && { reference: transaction.reference }),
    createdTimestamp: transaction.createdAt.toISOString(),
  };
}

export async function createTransaction(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const transaction = await transactionsService.createTransaction(
      req.user!.userId,
      req.params.accountNumber,
      req.body,
    );
    res.status(201).json(toTransactionResponse(transaction));
  } catch (err) {
    next(err);
  }
}

export async function listTransactions(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const transactions = await transactionsService.listTransactions(
      req.user!.userId,
      req.params.accountNumber,
    );
    res.json({ transactions: transactions.map(toTransactionResponse) });
  } catch (err) {
    next(err);
  }
}

export async function getTransaction(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const transaction = await transactionsService.getTransaction(
      req.user!.userId,
      req.params.accountNumber,
      req.params.transactionId,
    );
    res.json(toTransactionResponse(transaction));
  } catch (err) {
    next(err);
  }
}
