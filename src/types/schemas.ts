import { z } from 'zod';

const AddressSchema = z.object({
  line1: z.string().min(1),
  line2: z.string().optional(),
  line3: z.string().optional(),
  town: z.string().min(1),
  county: z.string().min(1),
  postcode: z.string().min(1),
});

export const CreateUserSchema = z.object({
  name: z.string().min(1),
  address: AddressSchema,
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/),
  email: z.string().email(),
  password: z.string().min(8),
});

export const UpdateUserSchema = z.object({
  name: z.string().min(1).optional(),
  address: AddressSchema.optional(),
  phoneNumber: z.string().regex(/^\+[1-9]\d{1,14}$/).optional(),
  email: z.string().email().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const CreateAccountSchema = z.object({
  name: z.string().min(1),
  accountType: z.enum(['personal']),
});

export const UpdateAccountSchema = z.object({
  name: z.string().min(1).optional(),
  accountType: z.enum(['personal']).optional(),
});

export const CreateTransactionSchema = z.object({
  amount: z.number().positive().max(10000),
  currency: z.enum(['GBP']),
  type: z.enum(['deposit', 'withdrawal']),
  reference: z.string().optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateAccountInput = z.infer<typeof CreateAccountSchema>;
export type UpdateAccountInput = z.infer<typeof UpdateAccountSchema>;
export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;
