import { User } from "@prisma/client";
import { Request, Response, NextFunction } from "express";

import * as usersService from "../services/users.service";
import { AppError } from "../middleware/errorHandler";

function isPrismaUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "P2002"
  );
}

function toUserResponse(user: User) {
  return {
    id: user.id,
    name: user.name,
    address: {
      line1: user.addressLine1,
      ...(user.addressLine2 && { line2: user.addressLine2 }),
      ...(user.addressLine3 && { line3: user.addressLine3 }),
      town: user.addressTown,
      county: user.addressCounty,
      postcode: user.addressPostcode,
    },
    phoneNumber: user.phoneNumber,
    email: user.email,
    createdTimestamp: user.createdAt.toISOString(),
    updatedTimestamp: user.updatedAt.toISOString(),
  };
}

export async function createUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await usersService.createUser(req.body);
    res.status(201).json(toUserResponse(user));
  } catch (err) {
    if (isPrismaUniqueViolation(err)) {
      next(new AppError(400, "Email address is already in use"));
      return;
    }
    next(err);
  }
}

export async function getUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await usersService.getUser(
      req.user!.userId,
      req.params.userId,
    );
    res.json(toUserResponse(user));
  } catch (err) {
    next(err);
  }
}

export async function updateUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await usersService.updateUser(
      req.user!.userId,
      req.params.userId,
      req.body,
    );
    res.json(toUserResponse(user));
  } catch (err) {
    if (isPrismaUniqueViolation(err)) {
      next(new AppError(400, "Email address is already in use"));
      return;
    }
    next(err);
  }
}

export async function deleteUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await usersService.deleteUser(req.user!.userId, req.params.userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
