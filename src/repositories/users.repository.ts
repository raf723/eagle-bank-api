import { prisma } from '../config/db';
import { CreateUserInput, UpdateUserInput } from '../types/schemas';

export async function createUser(
  data: CreateUserInput & { passwordHash: string; id: string },
) {
  return prisma.user.create({
    data: {
      id: data.id,
      name: data.name,
      addressLine1: data.address.line1,
      addressLine2: data.address.line2,
      addressLine3: data.address.line3,
      addressTown: data.address.town,
      addressCounty: data.address.county,
      addressPostcode: data.address.postcode,
      phoneNumber: data.phoneNumber,
      email: data.email,
      passwordHash: data.passwordHash,
    },
  });
}

export async function findUserById(id: string) {
  return prisma.user.findUnique({ where: { id } });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export async function updateUser(id: string, data: UpdateUserInput) {
  return prisma.user.update({
    where: { id },
    data: {
      name: data.name,
      phoneNumber: data.phoneNumber,
      email: data.email,
      ...(data.address && {
        addressLine1: data.address.line1,
        addressLine2: data.address.line2,
        addressLine3: data.address.line3,
        addressTown: data.address.town,
        addressCounty: data.address.county,
        addressPostcode: data.address.postcode,
      }),
    },
  });
}

export async function deleteUser(id: string) {
  return prisma.user.delete({ where: { id } });
}

export async function userHasAccounts(id: string): Promise<boolean> {
  const count = await prisma.account.count({ where: { userId: id } });
  return count > 0;
}
