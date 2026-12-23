import crypto from "node:crypto";
import mongoose from "mongoose";
import { Order } from "./order.model.js";
import { Batch } from "../batch/batch.model.js";
import { Payment } from "../payment/payment.model.js";
import { initSession } from "../payment/sslcommerz.js";
import { HttpError } from "../../utils/HttpError.js";
import { text, wholeNumber, phone, district } from "../../utils/validate.js";

// Creates a pending order with the total calculated on the server, then opens a payment session.
export async function placeOrder(user, body) {
  if (!mongoose.isValidObjectId(body.batchId)) throw new HttpError(404, "Batch not found");
  const batch = await Batch.findById(body.batchId).lean();
  if (!batch) throw new HttpError(404, "Batch not found");
  if (batch.status !== "open") throw new HttpError(400, "This batch is no longer open for orders");
  if (new Date(batch.harvestDate).getTime() <= Date.now()) throw new HttpError(400, "This harvest date has already passed");
  if (batch.operatorEmail === user.email) throw new HttpError(400, "You cannot order your own batch");

  const quantityKg = wholeNumber(body.quantityKg, "Quantity", { min: 1 });
  if (quantityKg < batch.minOrderKg) throw new HttpError(400, `Minimum order is ${batch.minOrderKg} kg`);
  if (quantityKg > batch.availableKg) {
    throw new HttpError(400, batch.availableKg > 0 ? `Only ${batch.availableKg} kg left` : "This batch is sold out");
  }

  const buyerPhone = phone(body.buyerPhone);
  const deliveryDistrict = district(body.deliveryDistrict, "Delivery district");
  const deliveryAddress = text(body.deliveryAddress, "Delivery address", { min: 8, max: 250 });

  const totalAmount = Math.round((quantityKg * batch.pricePerKg + batch.deliveryCharge) * 100) / 100;
  const tranId = `KH-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const order = await Order.create({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image,
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName,
    buyerName: user.name,
    buyerEmail: user.email,
    buyerPhone,
    deliveryAddress,
    deliveryDistrict,
    quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount,
    status: "pending",
    paymentStatus: "unpaid",
    tranId,
  });

  try {
    const gatewayUrl = await initSession({ order, buyer: user });
    return { orderId: order._id, tranId, gatewayUrl };
  } catch (err) {
    await Order.updateOne({ _id: order._id }, { $set: { status: "failed" } });
    throw err;
  }
}

export const myOrders = (email) => Order.find({ buyerEmail: email }).sort({ createdAt: -1 }).lean();

export async function orderByTran(tranId, email) {
  const order = await Order.findOne({ tranId, buyerEmail: email }).lean();
  if (!order) throw new HttpError(404, "Order not found");
  return order;
}

// Buyer overview cards, via aggregation.
export async function userStats(email) {
  const [[orders], [paid]] = await Promise.all([
    Order.aggregate([
      { $match: { buyerEmail: email } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          activeOrders: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0] } },
          deliveredOrders: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          totalKg: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched", "delivered"]] }, "$quantityKg", 0] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { buyerEmail: email, status: "VALID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    totalOrders: orders?.totalOrders || 0,
    activeOrders: orders?.activeOrders || 0,
    deliveredOrders: orders?.deliveredOrders || 0,
    totalKg: orders?.totalKg || 0,
    totalPaid: paid?.total || 0,
  };
}
