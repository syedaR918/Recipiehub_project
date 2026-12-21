import { Router } from "express";
import { body } from "express-validator";
import { param } from "express-validator";
import { Collection } from "../models/Collection.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../utils/errors.js";
import type { AuthRequest } from "../types/express.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (request: AuthRequest, response) => {
  const userId = request.user?.sub;
  if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
  const collections = await Collection.find({ userId })
    .populate("recipeIds")
    .sort({ createdAt: -1 });
  response.json({ count: collections.length, collections });
});

router.post(
  "/",
  validate([
    body("name").isString().trim().notEmpty().isLength({ max: 80 }),
    body("recipeIds").optional().isArray(),
  ]),
  async (request: AuthRequest, response) => {
    const userId = request.user?.sub;
    if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const collection = await Collection.create({
      userId,
      name: request.body.name,
      recipeIds: request.body.recipeIds ?? [],
    });
    response.status(201).json({ collection });
  }
);

router.put(
  "/:id",
  validate([
    param("id").isMongoId(),
    body("name").optional().isString().trim().notEmpty().isLength({ max: 80 }),
    body("recipeIds").optional().isArray(),
  ]),
  async (request: AuthRequest, response) => {
    const userId = request.user?.sub;
    if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const collection = await Collection.findOne({
      _id: request.params.id,
      userId,
    });
    if (!collection) throw new AppError(404, "Collection not found", "NOT_FOUND");
    if (request.body.name !== undefined) collection.name = request.body.name;
    if (request.body.recipeIds !== undefined) {
      collection.recipeIds = request.body.recipeIds;
    }
    await collection.save();
    response.json({ collection });
  }
);

router.delete(
  "/:id",
  validate([param("id").isMongoId()]),
  async (request: AuthRequest, response) => {
    const userId = request.user?.sub;
    if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const collection = await Collection.findOneAndDelete({
      _id: request.params.id,
      userId,
    });
    if (!collection) throw new AppError(404, "Collection not found", "NOT_FOUND");
    response.json({ message: "Collection deleted" });
  }
);

export default router;
