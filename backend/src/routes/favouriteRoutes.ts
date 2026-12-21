import { Router } from "express";
import { param } from "express-validator";
import { Favourite } from "../models/Favourite.js";
import { Recipe } from "../models/Recipe.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../utils/errors.js";
import type { AuthRequest } from "../types/express.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (request: AuthRequest, response) => {
  const userId = request.user?.sub;
  if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
  const favourites = await Favourite.find({ userId })
    .populate("recipeId")
    .sort({ savedAt: -1 });
  response.json({
    count: favourites.length,
    favourites: favourites.map((item) => item.recipeId),
  });
});

router.post(
  "/:recipeId",
  validate([param("recipeId").isMongoId()]),
  async (request: AuthRequest, response) => {
    const userId = request.user?.sub;
    if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const recipe = await Recipe.findById(request.params.recipeId);
    if (!recipe) throw new AppError(404, "Recipe not found", "NOT_FOUND");

    const favourite = await Favourite.findOneAndUpdate(
      { userId, recipeId: recipe.id },
      { $setOnInsert: { userId, recipeId: recipe.id } },
      { upsert: true, returnDocument: "after" }
    );
    response.status(201).json({ favourite });
  }
);

router.delete(
  "/:recipeId",
  validate([param("recipeId").isMongoId()]),
  async (request: AuthRequest, response) => {
    const userId = request.user?.sub;
    if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const recipeId = String(request.params.recipeId);
    const result = await Favourite.findOneAndDelete({
      userId,
      recipeId,
    });
    if (!result) throw new AppError(404, "Favourite not found", "NOT_FOUND");
    response.json({ message: "Removed from favourites" });
  }
);

export default router;
