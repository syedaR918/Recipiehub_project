import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import path from "node:path";
import authRoutes from "./routes/authRoutes.js";
import recipeRoutes from "./routes/recipeRoutes.js";
import favouriteRoutes from "./routes/favouriteRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import pantryRoutes from "./routes/pantryRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { seedRecipes } from "./data/seedRecipes.js";

export const app = express();
const port = Number(process.env.PORT ?? 5000);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      const allowed = [
        process.env.CORS_ORIGIN,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8081",
        "http://127.0.0.1:8081",
      ].filter((value): value is string => Boolean(value));
      if (!origin || allowed.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origin is not allowed by CORS"));
      }
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/favourites", favouriteRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api/pantry", pantryRoutes);

app.use((_request, response) => {
  response.status(404).json({
    error: { code: "NOT_FOUND", message: "API route not found" },
  });
});
app.use(errorHandler);

async function start(): Promise<void> {
  const mongoUri =
    process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/recipehub";

  await mongoose.connect(mongoUri);
  const seedCount = await seedRecipes();
  console.log(`RecipeHub database contains ${seedCount} starter recipes`);
  app.listen(port, () => {
    console.log(`RecipeHub API listening on http://localhost:${port}`);
  });
}

const isMainModule =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  start().catch((error: unknown) => {
    console.error("Failed to start RecipeHub API", error);
    process.exit(1);
  });
}
