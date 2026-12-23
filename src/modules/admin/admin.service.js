import mongoose from "mongoose";
import { User } from "../user/user.model.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { Crop } from "../crop/crop.model.js";
import { HttpError } from "../../utils/HttpError.js";

export const listUsers = () =>
  User.find({}, { name: 1, email: 1, image: 1, role: 1, phone: 1, district: 1, farmName: 1, isVerified: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .lean();

export async function setVerified(id, value) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "User not found");
  if (typeof value !== "boolean") throw new HttpError(400, "isVerified must be true or false");
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "User not found");
  if (user.role !== "operator") throw new HttpError(400, "Only operators can be verified");
  user.isVerified = value;
  await user.save();
  return { id: String(user._id), isVerified: user.isVerified };
}

export const listBatches = () => Batch.find().sort({ createdAt: -1 }).lean();

export async function listPayments() {
  const [payments, [sum]] = await Promise.all([
    Payment.find().sort({ createdAt: -1 }).lean(),
    Payment.aggregate([{ $match: { status: "VALID" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
  ]);
  return { payments, totalValidRevenue: sum?.total || 0 };
}

export async function stats() {
  const [users, allUsers, operators, crops, batchAgg, orders, revenue, byCategory, perMonth] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments(),
    User.aggregate([
      { $match: { role: "operator" } },
      { $group: { _id: null, total: { $sum: 1 }, pending: { $sum: { $cond: [{ $eq: ["$isVerified", true] }, 0, 1] } } } },
    ]),
    Crop.countDocuments(),
    Batch.aggregate([
      { $group: { _id: null, total: { $sum: 1 }, open: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } } } },
    ]),
    Order.countDocuments({ status: { $in: ["confirmed", "dispatched", "delivered"] } }),
    Payment.aggregate([{ $match: { status: "VALID" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    // Chart 1: revenue by crop category (VALID payments joined to their batch)
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $lookup: { from: "batches", localField: "batchId", foreignField: "_id", as: "batch" } },
      { $unwind: "$batch" },
      { $group: { _id: "$batch.category", revenue: { $sum: "$amount" } } },
      { $sort: { revenue: -1 } },
    ]),
    // Chart 2: paid orders per month
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, orders: { $sum: 1 }, revenue: { $sum: "$amount" } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return {
    totalUsers: allUsers,
    totalBuyers: users,
    totalOperators: operators[0]?.total || 0,
    pendingOperators: operators[0]?.pending || 0,
    totalCrops: crops,
    totalBatches: batchAgg[0]?.total || 0,
    openBatches: batchAgg[0]?.open || 0,
    totalOrders: orders,
    totalRevenue: revenue[0]?.total || 0,
    revenueByCategory: byCategory.map((r) => ({ category: r._id, revenue: r.revenue })),
    ordersPerMonth: perMonth.map((r) => ({ month: r._id, orders: r.orders, revenue: r.revenue })),
  };
}
