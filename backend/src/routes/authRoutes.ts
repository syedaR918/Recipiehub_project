import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body } from "express-validator";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../utils/errors.js";
import type { AuthRequest } from "../types/express.js";

const router = Router();

router.post(
  "/register",
  validate([
    body("name").trim().notEmpty().isLength({ min: 2, max: 100 }),
    body("email").trim().isEmail().normalizeEmail(),
    body("password").isString().isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  ]),
  async (request, response) => {
    const { name, email, password } = request.body as {
      name: string;
      email: string;
      password: string;
    };
    const normalizedEmail = email.toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError(409, "Email is already registered", "EMAIL_EXISTS");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    const token = createToken(user.id, user.email);
    response.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  }
);

router.post(
  "/login",
  validate([
    body("email").trim().isEmail().normalizeEmail(),
    body("password").isString().isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  ]),
  async (request, response) => {
    const { email, password } = request.body as {
      email: string;
      password: string;
    };
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+passwordHash"
    );
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    const token = createToken(user.id, user.email);
    response.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  }
);

router.get("/me", requireAuth, async (request: AuthRequest, response) => {
  const user = await User.findById(request.user?.sub);
  if (!user) throw new AppError(404, "User not found", "NOT_FOUND");
  response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    pantry: user.pantry,
    accessibility: user.accessibility,
  });
});

function createToken(userId: string, email: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new AppError(500, "JWT secret is not configured");
  return jwt.sign({ sub: userId, email }, secret, {
    expiresIn: "7d",
  });
}

export default router;
