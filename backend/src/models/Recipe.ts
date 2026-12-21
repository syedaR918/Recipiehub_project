import { Schema, model, type InferSchemaType } from "mongoose";

const ingredientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const recipeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    ingredients: { type: [ingredientSchema], required: true },
    steps: { type: [String], required: true },
    cookingTime: { type: Number, required: true, min: 1, max: 1440 },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
    },
    mealType: {
      type: String,
      enum: ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"],
      required: true,
    },
    dietTags: { type: [String], default: [] },
    image: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    isBuilt: { type: Boolean, default: false },
    sourceIngredients: { type: [ingredientSchema], default: [] },
  },
  { timestamps: true }
);

recipeSchema.index({
  title: "text",
  "ingredients.name": "text",
  description: "text",
});

export type RecipeDocument = InferSchemaType<typeof recipeSchema>;
export const Recipe = model("Recipe", recipeSchema);
