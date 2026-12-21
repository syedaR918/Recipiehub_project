import { Recipe } from "../models/Recipe.js";

const bases = [
  { name: "Egg", quantity: "2", description: "egg" },
  { name: "Tomato", quantity: "1", description: "tomato" },
  { name: "Chicken", quantity: "200 g", description: "chicken" },
  { name: "Rice", quantity: "1 cup", description: "rice" },
  { name: "Potato", quantity: "2", description: "potato" },
  { name: "Spinach", quantity: "100 g", description: "spinach" },
  { name: "Pasta", quantity: "200 g", description: "pasta" },
  { name: "Beef", quantity: "200 g", description: "beef" },
  { name: "Lentils", quantity: "1 cup", description: "lentils" },
  { name: "Chickpeas", quantity: "1 cup", description: "chickpeas" },
];

const vegetables = [
  "onion",
  "garlic",
  "carrot",
  "bell pepper",
  "broccoli",
  "mushroom",
];

const meals = ["Breakfast", "Lunch", "Dinner", "Snack", "Dessert"] as const;
const difficulties = ["Easy", "Medium", "Hard"] as const;

const dishImages: Record<string, string[]> = {
  Egg: [
    "https://images.unsplash.com/photo-1525351484163-7529414344d8",
    "https://images.unsplash.com/photo-1567620832903-9fc6debc209f",
  ],
  Tomato: [
    "https://images.unsplash.com/photo-1547592180-85f173990554",
    "https://images.unsplash.com/photo-1608897013039-887f21d8c804",
  ],
  Chicken: [
    "https://images.unsplash.com/photo-1532550907401-a500c9a57435",
    "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d",
  ],
  Rice: [
    "https://images.unsplash.com/photo-1512058564366-18510be2db19",
    "https://images.unsplash.com/photo-1596797038530-2c107229654b",
  ],
  Potato: [
    "https://images.unsplash.com/photo-1518977676601-b53f82aba655",
    "https://images.unsplash.com/photo-1573080496219-bb080dd4f877",
  ],
  Spinach: [
    "https://images.unsplash.com/photo-1576045057995-568f588f82fb",
    "https://images.unsplash.com/photo-1543362906-acfc16c67564",
  ],
  Pasta: [
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601",
    "https://images.unsplash.com/photo-1551183053-bf91a1d81141",
  ],
  Beef: [
    "https://images.unsplash.com/photo-1546964124-0cce460f38ef",
    "https://images.unsplash.com/photo-1600891964092-4316c288032e",
  ],
  Lentils: [
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d",
    "https://images.unsplash.com/photo-1604152135912-04a022e23696",
  ],
  Chickpeas: [
    "https://images.unsplash.com/photo-1574484284002-952d92456975",
    "https://images.unsplash.com/photo-1601050690597-df0568f70950",
  ],
};

function imageFor(baseName: string, index: number): string {
  const photos = dishImages[baseName] ?? dishImages.Tomato ?? [];
  const photo = photos[index % photos.length] ?? photos[0] ?? dishImages.Tomato![0];
  return `${photo}?auto=format&fit=crop&w=900&h=600&q=85&crop=center`;
}

export async function seedRecipes(): Promise<number> {
  const recipes = [];
  for (let index = 0; index < 120; index += 1) {
    const base = bases[index % bases.length];
    if (!base) continue;
    const vegetable = vegetables[index % vegetables.length] ?? "onion";
    const title = `${base.description[0]?.toUpperCase()}${base.description.slice(1)} ${vegetable} ${
      index % 4 === 0 ? "Skillet" : index % 4 === 1 ? "Bowl" : index % 4 === 2 ? "Stir-fry" : "Casserole"
    }`;
    recipes.push({
      title,
      description: `A simple ${base.description} dish paired with ${vegetable}.`,
      ingredients: [
        { name: base.name, quantity: base.quantity },
        { name: vegetable[0]?.toUpperCase() + vegetable.slice(1), quantity: "1 cup" },
        { name: "Onion", quantity: "1" },
        { name: "Salt", quantity: "1 tsp" },
        { name: "Oil", quantity: "1 tbsp" },
      ],
      steps: [
        "Wash and prepare every ingredient.",
        `Heat the oil and cook the ${vegetable} and onion until softened.`,
        `Add ${base.description} and cook until done.`,
        "Season with salt, serve hot, and adjust the seasoning.",
      ],
      cookingTime: 15 + (index % 6) * 10,
      difficulty: difficulties[index % difficulties.length],
      mealType: meals[index % meals.length],
      dietTags: index % 3 === 0 ? ["vegetarian"] : ["balanced"],
      image: imageFor(base.name, index),
      createdBy: null,
      isBuilt: false,
      sourceIngredients: [],
    });
  }

  await Recipe.deleteMany({ createdBy: null });
  await Recipe.insertMany(recipes);
  return recipes.length;
}
