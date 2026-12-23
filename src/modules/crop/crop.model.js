import mongoose from "mongoose";
import { CATEGORIES } from "../../config/constants.js";

const cropSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    image: { type: String, required: true },
    season: { type: String, default: "" },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const Crop = mongoose.models.Crop || mongoose.model("Crop", cropSchema);
