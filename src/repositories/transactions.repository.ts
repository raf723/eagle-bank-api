import { prisma } from "../config/db";
import { CreateTransactionInput } from "../types/schemas";

export async function createTransactionAtomic(
  data: CreateTransactionInput & { id: string; accountNumber: string },
) {
  return prisma.$transaction(async (tx) => {
    // Lock the row so concurrent requests queue rather than race
    await tx.$queryRaw`
      SELECT 1 FROM "Account"
      WHERE "accountNumber" = ${data.accountNumber}
      FOR UPDATE
    `;

    const delta = data.type === "deposit" ? data.amount : -data.amount;

    await tx.account.update({
      data: { balance: { increment: delta } },
      where: { accountNumber: data.accountNumber },
    });

    return tx.transaction.create({
      data: {
        id: data.id,
        amount: data.amount,
        currency: data.currency,
        type: data.type,
        reference: data.reference,
        accountNumber: data.accountNumber,
      },
    });
  });
}

export async function listTransactionsByAccountNumber(accountNumber: string) {
  return prisma.transaction.findMany({
    where: { accountNumber },
    orderBy: { createdAt: "desc" },
  });
}

export async function findTransactionById(id: string) {
  return prisma.transaction.findUnique({ where: { id } });
}
