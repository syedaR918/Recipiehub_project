import { Schema, model, type InferSchemaType } from "mongoose";

const pantryItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    pantry: { type: [pantryItemSchema], default: [] },
    accessibility: {
      textSize: {
        type: String,
        enum: ["small", "medium", "large"],
        default: "medium",
      },
      contrast: { type: String, enum: ["normal", "high"], default: "normal" },
    },
  },
  { timestamps: true }
);

export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
