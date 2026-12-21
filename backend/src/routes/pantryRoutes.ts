import { Router } from "express";
import { body } from "express-validator";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../utils/errors.js";
import type { AuthRequest } from "../types/express.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (request: AuthRequest, response) => {
  const user = await User.findById(request.user?.sub);
  if (!user) throw new AppError(404, "User not found", "NOT_FOUND");
  response.json({ pantry: user.pantry });
});

router.put(
  "/",
  validate([
    body("pantry").isArray(),
    body("pantry.*.name").isString().trim().notEmpty(),
  ]),
  async (request: AuthRequest, response) => {
    const user = await User.findByIdAndUpdate(
      request.user?.sub,
      { pantry: request.body.pantry },
      { returnDocument: "after", runValidators: true }
    );
    if (!user) throw new AppError(404, "User not found", "NOT_FOUND");
    response.json({ pantry: user.pantry });
  }
);

export default router;
