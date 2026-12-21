import { Schema, model } from "mongoose";

const collectionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    recipeIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Recipe" }],
      default: [],
    },
  },
  { timestamps: true }
);

collectionSchema.index({ userId: 1, name: 1 }, { unique: true });
export const Collection = model("Collection", collectionSchema);
