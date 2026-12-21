import type { NextFunction, Request, Response } from "express";
import { validationResult, type ValidationChain } from "express-validator";

export function validate(validations: ValidationChain[]) {
  return async (request: Request, response: Response, next: NextFunction) => {
    await Promise.all(validations.map((validation) => validation.run(request)));
    const result = validationResult(request);
    if (result.isEmpty()) {
      next();
      return;
    }
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input",
        details: result.array(),
      },
    });
  };
}
