import { Router } from "express";

import * as usersController from "../controllers/users.controller";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/authenticate";
import { CreateUserSchema, UpdateUserSchema } from "../types/schemas";

export const usersRouter = Router();

usersRouter.post("/", validate(CreateUserSchema), usersController.createUser);
usersRouter.get("/:userId", authenticate, usersController.getUser);
usersRouter.patch(
  "/:userId",
  authenticate,
  validate(UpdateUserSchema),
  usersController.updateUser,
);
usersRouter.delete("/:userId", authenticate, usersController.deleteUser);
