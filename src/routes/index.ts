import { Router } from "express";

import { authRouter } from "./auth.routes";
import { usersRouter } from "./users.routes";
import { accountsRouter } from "./accounts.routes";
import { transactionsRouter } from "./transactions.routes";

export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/users", usersRouter);
v1Router.use("/accounts", accountsRouter);
v1Router.use("/accounts/:accountNumber/transactions", transactionsRouter);
