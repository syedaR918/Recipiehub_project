import type { ErrorRequestHandler } from "express";
import { AppError } from "../utils/errors.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response
) => {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    });
    return;
  }

  if (error?.name === "ValidationError") {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: error.message },
    });
    return;
  }

  if (error?.code === 11000) {
    response.status(409).json({
      error: { code: "CONFLICT", message: "Resource already exists" },
    });
    return;
  }

  console.error(error);
  response.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
  });
};
