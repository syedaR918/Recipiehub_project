import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../src/server.js";
import { User } from "../src/models/User.js";
import { Recipe } from "../src/models/Recipe.js";
import { Favourite } from "../src/models/Favourite.js";
import { Collection } from "../src/models/Collection.js";
import { seedRecipes } from "../src/data/seedRecipes.js";
import { normalizeIngredient } from "../src/services/ingredients.js";

process.env.JWT_SECRET = "integration-test-secret";

let token = "";
let recipeId = "";

before(async () => {
  await mongoose.connect(
    process.env.TEST_MONGODB_URI ??
      "mongodb://127.0.0.1:27017/recipehub_test"
  );
});

after(async () => {
  await mongoose.disconnect();
});

test("normalizes ingredient names", () => {
  assert.equal(normalizeIngredient("  TOMATOES "), "tomato");
});

test("registers and logs in a user", async () => {
  const registration = await request(app).post("/api/auth/register").send({
    name: "Test Cook",
    email: "cook@example.com",
    password: "password123",
  });
  assert.equal(registration.status, 201);
  token = registration.body.token as string;

  const login = await request(app).post("/api/auth/login").send({
    email: "cook@example.com",
    password: "password123",
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const protectedProfile = await request(app)
    .get("/api/auth/me")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(protectedProfile.status, 200);
});

test("rejects unauthorized private routes", async () => {
  const response = await request(app).get("/api/favourites");
  assert.equal(response.status, 401);
});

test("seeds at least 100 starter recipes", async () => {
  const count = await seedRecipes();
  assert.ok(count >= 100);
});

test("searches recipes and reports matching data", async () => {
  const recipe = await Recipe.create({
    title: "Tomato Egg Skillet",
    description: "Simple skillet",
    ingredients: [
      { name: "Egg", quantity: "2" },
      { name: "Tomato", quantity: "1" },
      { name: "Onion", quantity: "1" },
    ],
    steps: ["Cook eggs.", "Add tomato and onion."],
    cookingTime: 20,
    difficulty: "Easy",
    mealType: "Breakfast",
    dietTags: ["vegetarian"],
  });
  recipeId = recipe.id;

  const response = await request(app).get(
    "/api/recipes/search?ingredients=egg,tomato"
  );
  assert.equal(response.status, 200);
  assert.ok(response.body.count >= 1);
  assert.ok(response.body.matches[0].matchPercentage >= 1);
});

test("builds and saves a draft recipe", async () => {
  const build = await request(app).post("/api/recipes/build").send({
    ingredients: [
      { name: "Egg", quantity: "2" },
      { name: "Tomato", quantity: "1" },
    ],
    mealType: "Breakfast",
    cookingTime: 25,
    difficulty: "Medium",
  });
  assert.equal(build.status, 201);
  assert.equal(build.body.draft.isBuilt, true);
  assert.equal(build.body.draft.cookingTime, 25);
  assert.equal(build.body.draft.difficulty, "Medium");

  const created = await request(app)
    .post("/api/recipes")
    .set("Authorization", `Bearer ${token}`)
    .send(build.body.draft);
  assert.equal(created.status, 201);
  const createdId = created.body.recipe._id as string;
  const edited = await request(app)
    .put(`/api/recipes/${createdId}`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      ...build.body.draft,
      title: "Edited Builder Recipe",
      steps: ["Prepare the ingredients.", "Cook and serve."],
    });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.recipe.title, "Edited Builder Recipe");
});

test("adds and removes a favourite", async () => {
  const add = await request(app)
    .post(`/api/favourites/${recipeId}`)
    .set("Authorization", `Bearer ${token}`);
  assert.equal(add.status, 201);

  const list = await request(app)
    .get("/api/favourites")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(list.status, 200);
  assert.ok(list.body.count >= 1);

  const remove = await request(app)
    .delete(`/api/favourites/${recipeId}`)
    .set("Authorization", `Bearer ${token}`);
  assert.equal(remove.status, 200);
});

test("creates a collection and updates pantry", async () => {
  const collection = await request(app)
    .post("/api/collections")
    .set("Authorization", `Bearer ${token}`)
    .send({ name: "Quick Meals", recipeIds: [recipeId] });
  assert.equal(collection.status, 201);

  const pantry = await request(app)
    .put("/api/pantry")
    .set("Authorization", `Bearer ${token}`)
    .send({ pantry: [{ name: "Egg" }, { name: "Tomato" }] });
  assert.equal(pantry.status, 200);
  assert.equal(pantry.body.pantry.length, 2);
});

test("cleans test documents", async () => {
  await Favourite.deleteMany({});
  await Collection.deleteMany({});
  await Recipe.deleteMany({});
  await User.deleteMany({});
});
