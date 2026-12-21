export type Difficulty = "Easy" | "Medium" | "Hard";
export type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack" | "Dessert";

export interface Ingredient {
  name: string;
  quantity: string;
}

export interface Recipe {
  _id: string;
  title: string;
  description: string;
  ingredients: Ingredient[];
  steps: string[];
  cookingTime: number;
  difficulty: Difficulty;
  mealType: MealType;
  dietTags: string[];
  image?: string;
  createdBy?: string | null;
  isBuilt?: boolean;
}

export interface MatchResult {
  recipe: Recipe;
  matchPercentage: number;
  matchedIngredients: string[];
  missingIngredients: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  pantry?: Array<{ name: string }>;
}
