import mongoose from "mongoose";
import { TRANSACTION_STATUSES } from "../../config/constants.js";

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
    tranId: { type: String, required: true, unique: true },
    valId: { type: String, default: "" },
    amount: { type: Number, required: true },
    currency: { type: String, default: "BDT" },
    status: { type: String, enum: TRANSACTION_STATUSES, required: true },
    cardType: { type: String, default: "" },
    buyerEmail: { type: String, index: true },
    operatorEmail: { type: String, index: true },
    cropName: String,
    batchTitle: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
