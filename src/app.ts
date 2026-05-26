import express from "express";

import { v1Router } from "./routes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

app.use(express.json());

app.use("/v1", v1Router);

app.use(errorHandler);

export { app };
