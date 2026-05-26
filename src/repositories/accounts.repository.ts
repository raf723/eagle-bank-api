import { prisma } from '../config/db';
import { CreateAccountInput, UpdateAccountInput } from '../types/schemas';

export async function createAccount(
  data: CreateAccountInput & { accountNumber: string; userId: string },
) {
  return prisma.account.create({
    data: {
      accountNumber: data.accountNumber,
      name: data.name,
      accountType: data.accountType,
      userId: data.userId,
    },
  });
}

export async function findAccountByNumber(accountNumber: string) {
  return prisma.account.findUnique({ where: { accountNumber } });
}

export async function listAccountsByUserId(userId: string) {
  return prisma.account.findMany({ where: { userId } });
}

export async function updateAccount(
  accountNumber: string,
  data: UpdateAccountInput,
) {
  return prisma.account.update({
    where: { accountNumber },
    data: {
      name: data.name,
      accountType: data.accountType,
    },
  });
}

export async function deleteAccount(accountNumber: string) {
  return prisma.account.delete({ where: { accountNumber } });
}

export async function updateAccountBalance(
  accountNumber: string,
  newBalance: number,
) {
  return prisma.account.update({
    where: { accountNumber },
    data: { balance: newBalance },
  });
}

export async function accountHasTransactions(accountNumber: string): Promise<boolean> {
  const count = await prisma.transaction.count({ where: { accountNumber } });
  return count > 0;
}
