import { Request, Response, NextFunction } from "express";
import { Account } from "@prisma/client";

import * as accountsService from "../services/accounts.service";

function toAccountResponse(account: Account) {
  return {
    accountNumber: account.accountNumber,
    sortCode: account.sortCode,
    name: account.name,
    accountType: account.accountType,
    balance: parseFloat(account.balance.toString()),
    currency: account.currency,
    createdTimestamp: account.createdAt.toISOString(),
    updatedTimestamp: account.updatedAt.toISOString(),
  };
}

export async function createAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = await accountsService.createAccount(
      req.user!.userId,
      req.body,
    );
    res.status(201).json(toAccountResponse(account));
  } catch (err) {
    next(err);
  }
}

export async function listAccounts(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const accounts = await accountsService.listAccounts(req.user!.userId);
    res.json({ accounts: accounts.map(toAccountResponse) });
  } catch (err) {
    next(err);
  }
}

export async function getAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = await accountsService.getAccount(
      req.user!.userId,
      req.params.accountNumber,
    );
    res.json(toAccountResponse(account));
  } catch (err) {
    next(err);
  }
}

export async function updateAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const account = await accountsService.updateAccount(
      req.user!.userId,
      req.params.accountNumber,
      req.body,
    );
    res.json(toAccountResponse(account));
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await accountsService.deleteAccount(
      req.user!.userId,
      req.params.accountNumber,
    );
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
