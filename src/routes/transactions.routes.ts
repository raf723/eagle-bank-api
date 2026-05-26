import { Router } from "express";

import * as transactionsController from "../controllers/transactions.controller";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/authenticate";
import { CreateTransactionSchema } from "../types/schemas";

export const transactionsRouter = Router({ mergeParams: true });

transactionsRouter.post(
  "/",
  authenticate,
  validate(CreateTransactionSchema),
  transactionsController.createTransaction,
);
transactionsRouter.get(
  "/",
  authenticate,
  transactionsController.listTransactions,
);
transactionsRouter.get(
  "/:transactionId",
  authenticate,
  transactionsController.getTransaction,
);
