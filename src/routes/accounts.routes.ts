import { Router } from "express";

import * as accountsController from "../controllers/accounts.controller";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/authenticate";
import { CreateAccountSchema, UpdateAccountSchema } from "../types/schemas";

export const accountsRouter = Router();

accountsRouter.post(
  "/",
  authenticate,
  validate(CreateAccountSchema),
  accountsController.createAccount,
);
accountsRouter.get("/", authenticate, accountsController.listAccounts);
accountsRouter.get(
  "/:accountNumber",
  authenticate,
  accountsController.getAccount,
);
accountsRouter.patch(
  "/:accountNumber",
  authenticate,
  validate(UpdateAccountSchema),
  accountsController.updateAccount,
);
accountsRouter.delete(
  "/:accountNumber",
  authenticate,
  accountsController.deleteAccount,
);
