import { Schema, model } from "mongoose";

const favouriteSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipeId: {
      type: Schema.Types.ObjectId,
      ref: "Recipe",
      required: true,
      index: true,
    },
    savedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

favouriteSchema.index({ userId: 1, recipeId: 1 }, { unique: true });
export const Favourite = model("Favourite", favouriteSchema);
