import mongoose from "mongoose";
import { Batch } from "./batch.model.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { CATEGORIES, DISTRICTS, BATCH_TRANSITIONS } from "../../config/constants.js";
import { HttpError } from "../../utils/HttpError.js";
import { bad, text, wholeNumber, money, imageUrl, district, futureDate, escapeRegex } from "../../utils/validate.js";

const notFound = () => new HttpError(404, "Batch not found");
const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw notFound();
};

// ---------- Public listing: search, filter, sort and pagination run in MongoDB ----------
const SORTS = {
  latest: { createdAt: -1, _id: -1 },
  "price-asc": { pricePerKg: 1, _id: 1 },
  "price-desc": { pricePerKg: -1, _id: 1 },
  "harvest-asc": { harvestDate: 1, _id: 1 },
};

export async function listBatches(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 9));

  const filter = { status: "open" };
  const search = typeof query.search === "string" ? query.search.trim().slice(0, 60) : "";
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: rx }, { cropName: rx }];
  }
  if (CATEGORIES.includes(query.category)) filter.category = query.category;
  if (DISTRICTS.includes(query.district)) filter.district = query.district;
  if (query.available === "true" || query.available === "1") {
    filter.availableKg = { $gt: 0 };
    filter.harvestDate = { $gt: new Date() };
  }

  const sort = SORTS[query.sort] || SORTS.latest;
  const [batches, total] = await Promise.all([
    Batch.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Batch.countDocuments(filter),
  ]);
  return { batches, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getBatch(id) {
  assertId(id);
  const batch = await Batch.findById(id).lean();
  if (!batch) throw notFound();
  return batch;
}

// ---------- Operator: create / edit / delete ----------
function parseFields(body) {
  const totalKg = wholeNumber(body.totalKg, "Total kg", { min: 1 });
  const minOrderKg = wholeNumber(body.minOrderKg, "Minimum order", { min: 1 });
  if (minOrderKg > totalKg) bad("Minimum order cannot be more than the total kg");
  return {
    title: text(body.title, "Title", { min: 5, max: 120 }),
    description: text(body.description, "Description", { min: 20, max: 1000 }),
    image: imageUrl(body.image, "Image"),
    district: district(body.district),
    harvestDate: futureDate(body.harvestDate, "Harvest date"),
    totalKg,
    pricePerKg: money(body.pricePerKg, "Price per kg", { min: 1 }),
    minOrderKg,
    deliveryCharge: money(body.deliveryCharge, "Delivery charge", { min: 0 }),
  };
}

export async function createBatch(user, body) {
  if (!mongoose.isValidObjectId(body.cropId)) bad("Choose a crop");
  const crop = await Crop.findById(body.cropId).lean();
  if (!crop || !crop.isActive) bad("Choose an active crop");
  const data = parseFields(body);
  return Batch.create({
    ...data,
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,
    availableKg: data.totalKg,
    status: "open",
    operatorName: user.name,
    operatorEmail: user.email,
    farmName: user.farmName,
  });
}

async function ownBatch(id, user) {
  assertId(id);
  const batch = await Batch.findById(id);
  if (!batch || batch.operatorEmail !== user.email) throw notFound();
  return batch;
}

export async function updateBatch(id, user, body) {
  const batch = await ownBatch(id, user);
  if (batch.status !== "open") throw new HttpError(400, "Only open batches can be edited");

  const data = parseFields(body);
  const sold = batch.totalKg - batch.availableKg;
  if (data.totalKg < sold) throw new HttpError(400, `Total kg cannot be lower than the ${sold} kg already sold`);

  // $inc keeps availableKg correct even if an order is paid at the same moment.
  const updated = await Batch.findOneAndUpdate(
    { _id: batch._id, operatorEmail: user.email, status: "open", totalKg: batch.totalKg },
    { $set: data, $inc: { availableKg: data.totalKg - batch.totalKg } },
    { new: true }
  );
  if (!updated) throw new HttpError(409, "This batch just changed. Reload the page and try again.");
  return updated;
}

export async function deleteBatch(id, user) {
  const batch = await ownBatch(id, user);
  const hasSales = await Order.exists({
    batchId: batch._id,
    status: { $in: ["confirmed", "dispatched", "delivered"] },
  });
  if (hasSales) throw new HttpError(409, "This batch has confirmed orders and cannot be deleted");
  await Order.deleteMany({ batchId: batch._id, paymentStatus: "unpaid" });
  await batch.deleteOne();
}

// ---------- Operator: status changes cascade to the batch's orders ----------
export async function changeStatus(id, user, next) {
  const batch = await ownBatch(id, user);
  const allowed = BATCH_TRANSITIONS[batch.status] || [];
  if (!allowed.includes(next)) {
    throw new HttpError(400, `A ${batch.status} batch cannot be changed to ${next}`);
  }

  const updated = await Batch.findOneAndUpdate(
    { _id: batch._id, status: batch.status },
    { $set: { status: next } },
    { new: true }
  );
  if (!updated) throw new HttpError(409, "This batch just changed. Reload the page and try again.");

  if (next === "dispatched") {
    await Order.updateMany({ batchId: batch._id, status: "confirmed" }, { $set: { status: "dispatched" } });
  } else if (next === "delivered") {
    await Order.updateMany({ batchId: batch._id, status: "dispatched" }, { $set: { status: "delivered" } });
  } else if (next === "cancelled") {
    // Paid orders get refunded later; unpaid ones just close.
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } }
    );
    await Order.updateMany({ batchId: batch._id, status: "pending" }, { $set: { status: "cancelled" } });
  }
  return updated;
}

// ---------- Operator: own data ----------
export const myBatches = (email) => Batch.find({ operatorEmail: email }).sort({ createdAt: -1 }).lean();

export async function batchOrders(id, user) {
  const batch = await ownBatch(id, user);
  const [orders, [sales]] = await Promise.all([
    Order.find({ batchId: batch._id, paymentStatus: { $in: ["paid", "refund_pending"] } })
      .sort({ createdAt: -1 })
      .lean(),
    Order.aggregate([
      { $match: { batchId: batch._id, status: { $in: ["confirmed", "dispatched", "delivered"] } } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          kgSold: { $sum: "$quantityKg" },
          revenue: { $sum: "$totalAmount" },
        },
      },
    ]),
  ]);
  return {
    batch: batch.toObject(),
    orders,
    summary: {
      totalOrders: sales?.totalOrders || 0,
      kgSold: sales?.kgSold || 0,
      kgLeft: batch.availableKg,
      revenue: sales?.revenue || 0,
    },
  };
}

// Operator overview cards, built with MongoDB aggregation.
export async function operatorStats(email) {
  const [[batches], [revenue]] = await Promise.all([
    Batch.aggregate([
      { $match: { operatorEmail: email } },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } },
          totalKgSold: { $sum: { $subtract: ["$totalKg", "$availableKg"] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { operatorEmail: email, status: "VALID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    totalBatches: batches?.totalBatches || 0,
    openBatches: batches?.openBatches || 0,
    totalKgSold: batches?.totalKgSold || 0,
    totalRevenue: revenue?.total || 0,
  };
}
