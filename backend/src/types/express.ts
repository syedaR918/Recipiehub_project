import type { Request } from "express";
import type { JwtPayload } from "jsonwebtoken";

export interface AuthPayload extends JwtPayload {
  sub: string;
  email: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}
