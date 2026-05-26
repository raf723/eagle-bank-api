import { ZodSchema, ZodError } from "zod";
import { Request, Response, NextFunction } from "express";

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = (result.error as ZodError).errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
        type: e.code,
      }));
      res.status(400).json({ message: "Validation failed", details });
      return;
    }

    req.body = result.data;
    next();
  };
}
