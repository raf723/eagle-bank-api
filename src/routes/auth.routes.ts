import { Router } from "express";

import * as authController from "../controllers/auth.controller";
import { validate } from "../middleware/validate";
import { LoginSchema } from "../types/schemas";

export const authRouter = Router();

authRouter.post("/login", validate(LoginSchema), authController.login);
