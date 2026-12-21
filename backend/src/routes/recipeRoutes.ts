import { Router } from "express";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { body, param, query } from "express-validator";
import { Recipe } from "../models/Recipe.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../utils/errors.js";
import {
  normalizeIngredient,
  parseIngredientNames,
} from "../services/ingredients.js";
import type { AuthRequest } from "../types/express.js";

const router = Router();

const uploadDirectory = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });
const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (["image/jpeg", "image/png"].includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(new AppError(400, "Only JPG and PNG images are allowed"));
    }
  },
});

router.get(
  "/search",
  validate([
    query("ingredients").optional().isString(),
    query("time").optional().isInt({ min: 1 }),
    query("difficulty").optional().isIn(["Easy", "Medium", "Hard"]),
    query("mealType")
      .optional()
      .isIn(["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"]),
  ]),
  async (request, response) => {
    const requested = parseIngredientNames(request.query.ingredients);
    const filter: Record<string, unknown> = {};
    if (request.query.time) {
      filter.cookingTime = { $lte: Number(request.query.time) };
    }
    if (request.query.difficulty) {
      filter.difficulty = request.query.difficulty;
    }
    if (request.query.mealType) {
      filter.mealType = request.query.mealType;
    }
    if (typeof request.query.diet === "string") {
      filter.dietTags = request.query.diet;
    }

    const recipes = await Recipe.find(filter).limit(500);
    const matches = recipes
      .map((recipe) => {
        const recipeIngredients = recipe.ingredients.map((item) =>
          normalizeIngredient(item.name)
        );
        const matched = requested.filter((name) =>
          recipeIngredients.some(
            (ingredient) =>
              ingredient === name ||
              ingredient.includes(name) ||
              name.includes(ingredient)
          )
        );
        const missing = recipeIngredients.filter(
          (name) =>
            !requested.some(
              (ingredient) =>
                name === ingredient ||
                name.includes(ingredient) ||
                ingredient.includes(name)
            )
        );
        const matchPercentage =
          recipeIngredients.length === 0
            ? 0
            : Math.round((matched.length / recipeIngredients.length) * 100);
        return {
          recipe,
          matchPercentage,
          matchedIngredients: matched,
          missingIngredients: [...new Set(missing)],
        };
      })
      .filter(({ recipe, matchPercentage }) =>
        requested.length === 0 ? true : matchPercentage > 0 || recipe.ingredients.length === 0
      )
      .sort(
        (left, right) =>
          right.matchPercentage - left.matchPercentage ||
          left.recipe.cookingTime - right.recipe.cookingTime
      );

    response.json({ count: matches.length, matches });
  }
);

router.post(
  "/build",
  validate([
    body("ingredients")
      .isArray({ min: 1 })
      .withMessage("At least one ingredient is required"),
    body("ingredients.*.name").isString().trim().notEmpty(),
    body("ingredients.*.quantity").isString().trim().notEmpty(),
    body("cookingTime").optional().isInt({ min: 1, max: 1440 }),
    body("difficulty").optional().isIn(["Easy", "Medium", "Hard"]),
    body("mealType").optional().isIn(["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"]),
  ]),
  async (request, response) => {
    const ingredients = request.body.ingredients as Array<{
      name: string;
      quantity: string;
    }>;
    const names = ingredients.map((item) => normalizeIngredient(item.name));
    const hasEgg = names.some((name) => name.includes("egg"));
    const hasVegetable = names.some((name) =>
      ["tomato", "onion", "pepper", "spinach", "carrot"].some((item) =>
        name.includes(item)
      )
    );
    const isSoup = names.length >= 3 && names.every((name) => name.includes("stock") || name.length > 3);
    const template = hasEgg
      ? "Omelette"
      : isSoup
        ? "Soup"
        : hasVegetable
          ? "Stir-fry"
          : "Simple Pan-Cooked";
    const ingredientList = ingredients.map(
      (item) => `${item.quantity} ${item.name}`
    );
    response.status(201).json({
      draft: {
        title: `${template} with ${ingredients
          .slice(0, 3)
          .map((item) => item.name)
          .join(", ")}`,
        description: `A quick ${template.toLowerCase()} made from your selected ingredients.`,
        ingredients,
        steps: [
          "Prepare and measure all ingredients.",
          `Combine ${ingredientList.slice(0, 3).join(", ")} in a suitable pan.`,
          `Cook over medium heat until fully cooked, about ${Math.min(45, 10 + ingredients.length * 5)} minutes.`,
          "Season to taste, serve hot, and adjust the quantities before saving.",
        ],
        cookingTime: request.body.cookingTime
          ? Number(request.body.cookingTime)
          : Math.min(45, 10 + ingredients.length * 5),
        difficulty: request.body.difficulty ?? "Easy",
        mealType: request.body.mealType ?? "Lunch",
        dietTags: Array.isArray(request.body.dietTags)
          ? request.body.dietTags
          : [],
        isBuilt: true,
        sourceIngredients: ingredients,
      },
    });
  }
);

router.get(
  "/:id",
  validate([param("id").isMongoId()]),
  async (request, response) => {
    const recipe = await Recipe.findById(request.params.id);
    if (!recipe) throw new AppError(404, "Recipe not found", "NOT_FOUND");
    response.json({ recipe });
  }
);

router.get(
  "/",
  requireAuth,
  async (request: AuthRequest, response) => {
    const userId = request.user?.sub;
    if (!userId) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const recipes = await Recipe.find({ createdBy: userId }).sort({
      createdAt: -1,
    });
    response.json({ count: recipes.length, recipes });
  }
);

const recipeValidation = [
  body("title").isString().trim().notEmpty().isLength({ max: 160 }),
  body("ingredients").isArray({ min: 1 }),
  body("ingredients.*.name").isString().trim().notEmpty(),
  body("ingredients.*.quantity").isString().trim().notEmpty(),
  body("steps").isArray({ min: 1 }),
  body("steps.*").isString().trim().notEmpty(),
  body("cookingTime").isInt({ min: 1, max: 1440 }),
  body("difficulty").isIn(["Easy", "Medium", "Hard"]),
  body("mealType").isIn(["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"]),
];

router.post("/", requireAuth, validate(recipeValidation), async (request: AuthRequest, response) => {
  const recipe = await Recipe.create({
    ...request.body,
    createdBy: request.user?.sub,
  });
  response.status(201).json({ recipe });
});

router.put(
  "/:id",
  requireAuth,
  validate([param("id").isMongoId(), ...recipeValidation]),
  async (request: AuthRequest, response) => {
    const existing = await Recipe.findById(request.params.id);
    if (!existing) throw new AppError(404, "Recipe not found", "NOT_FOUND");
    if (existing.createdBy?.toString() !== request.user?.sub) {
      throw new AppError(403, "You can only edit your own recipes", "FORBIDDEN");
    }
    Object.assign(existing, request.body);
    await existing.save();
    response.json({ recipe: existing });
  }
);

router.delete(
  "/:id",
  requireAuth,
  validate([param("id").isMongoId()]),
  async (request: AuthRequest, response) => {
    const existing = await Recipe.findById(request.params.id);
    if (!existing) throw new AppError(404, "Recipe not found", "NOT_FOUND");
    if (existing.createdBy?.toString() !== request.user?.sub) {
      throw new AppError(403, "You can only delete your own recipes", "FORBIDDEN");
    }
    await existing.deleteOne();
    response.json({ message: "Recipe deleted" });
  }
);

router.post("/upload", requireAuth, upload.single("image"), (request, response) => {
  if (!request.file) throw new AppError(400, "Image file is required");
  response.status(201).json({ image: `/uploads/${request.file.filename}` });
});

export default router;
