import type { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import type { AuthPayload, AuthRequest } from "../types/express.js";
import { AppError } from "../utils/errors.js";

export function requireAuth(
  request: AuthRequest,
  _response: Response,
  next: NextFunction
): void {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication required", "UNAUTHORIZED");
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, "Server authentication is not configured");
  }

  try {
    const payload = jwt.verify(
      authorization.slice(7),
      secret
    ) as AuthPayload;
    request.user = payload;
    next();
  } catch {
    throw new AppError(401, "Invalid or expired token", "UNAUTHORIZED");
  }
}
