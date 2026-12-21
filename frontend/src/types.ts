export interface Ingredient {
  name: string
  quantity: string
}

export interface Recipe {
  _id: string
  title: string
  description: string
  ingredients: Ingredient[]
  steps: string[]
  cookingTime: number
  difficulty: 'Easy' | 'Medium' | 'Hard'
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | 'Dessert'
  dietTags: string[]
  image?: string
  createdBy?: string | null
  isBuilt?: boolean
  sourceIngredients?: Ingredient[]
}

export interface MatchResult {
  recipe: Recipe
  matchPercentage: number
  matchedIngredients: string[]
  missingIngredients: string[]
}

export interface User {
  id: string
  name: string
  email: string
  pantry?: Array<{ name: string }>
  accessibility?: { textSize: 'small' | 'medium' | 'large'; contrast: 'normal' | 'high' }
}

export interface Collection {
  _id: string
  name: string
  recipeIds: Recipe[]
}
