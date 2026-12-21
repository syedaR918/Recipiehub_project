import "dotenv/config";
import mongoose from "mongoose";
import { seedRecipes } from "../data/seedRecipes.js";

const mongoUri =
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/recipehub";

await mongoose.connect(mongoUri);
const count = await seedRecipes();
console.log(`Seeded ${count} RecipeHub starter recipes`);
await mongoose.disconnect();
