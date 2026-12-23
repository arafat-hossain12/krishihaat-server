import mongoose from "mongoose";
import { BATCH_STATUSES, CATEGORIES } from "../../config/constants.js";

const batchSchema = new mongoose.Schema(
  {
    cropId: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", required: true, index: true },
    cropName: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    district: { type: String, required: true },
    harvestDate: { type: Date, required: true },
    totalKg: { type: Number, required: true, min: 1 },
    availableKg: { type: Number, required: true, min: 0 },
    pricePerKg: { type: Number, required: true, min: 0 },
    minOrderKg: { type: Number, required: true, min: 1 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    status: { type: String, enum: BATCH_STATUSES, default: "open" },
    operatorName: { type: String, required: true },
    operatorEmail: { type: String, required: true, index: true },
    farmName: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

batchSchema.index({ status: 1, createdAt: -1 });
batchSchema.index({ status: 1, harvestDate: 1 });

export const Batch = mongoose.models.Batch || mongoose.model("Batch", batchSchema);
