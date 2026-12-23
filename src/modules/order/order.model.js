import mongoose from "mongoose";
import { ORDER_STATUSES, PAYMENT_STATES } from "../../config/constants.js";

const orderSchema = new mongoose.Schema(
  {
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    batchTitle: String,
    cropName: String,
    image: String,
    harvestDate: Date,
    operatorEmail: { type: String, index: true },
    farmName: String,
    buyerName: String,
    buyerEmail: { type: String, required: true, index: true },
    buyerPhone: String,
    deliveryAddress: String,
    deliveryDistrict: String,
    quantityKg: { type: Number, required: true, min: 1 },
    pricePerKg: { type: Number, required: true },
    deliveryCharge: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "pending" },
    paymentStatus: { type: String, enum: PAYMENT_STATES, default: "unpaid" },
    tranId: { type: String, required: true, unique: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
