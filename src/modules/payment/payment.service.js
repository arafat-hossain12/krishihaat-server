import { Order } from "../order/order.model.js";
import { Batch } from "../batch/batch.model.js";
import { Payment } from "./payment.model.js";
import { validatePayment } from "./sslcommerz.js";

// Returns { outcome: "paid" | "soldout" | "invalid" | "notfound", order }
// Safe to call more than once for the same tranId (SSLCommerz may retry the callback).
export async function handleSuccess(tranId, body = {}) {
  const order = await Order.findOne({ tranId });
  if (!order) return { outcome: "notfound" };

  // Already processed earlier.
  if (order.status !== "pending") {
    return { outcome: order.paymentStatus === "paid" ? "paid" : order.status === "cancelled" ? "soldout" : "invalid", order };
  }

  const check = body.val_id ? await validatePayment(body.val_id) : null;
  const ok =
    check &&
    ["VALID", "VALIDATED"].includes(check.status) &&
    check.tran_id === tranId &&
    Number(check.currency_amount ?? check.amount) === order.totalAmount;

  if (!ok) {
    await Order.updateOne({ _id: order._id, status: "pending" }, { $set: { status: "failed" } });
    await recordPayment(order, { status: "FAILED", valId: body.val_id || "", cardType: check?.card_type });
    return { outcome: "invalid", order };
  }

  // Claim the order atomically so a retried callback cannot process it twice.
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, status: "pending" },
    { $set: { status: "confirmed", paymentStatus: "paid" } },
    { new: true }
  );
  if (!claimed) return { outcome: "paid", order };

  await recordPayment(order, { status: "VALID", valId: body.val_id, cardType: check.card_type });

  // Overselling guard: decrease stock only if enough kg is still left, in ONE atomic update.
  const batch = await Batch.findOneAndUpdate(
    { _id: order.batchId, status: "open", availableKg: { $gte: order.quantityKg } },
    { $inc: { availableKg: -order.quantityKg } },
    { new: true }
  );
  if (!batch) {
    // Someone else bought the last kg first. Keep the VALID payment record, mark for refund.
    const cancelled = await Order.findByIdAndUpdate(
      order._id,
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
      { new: true }
    );
    return { outcome: "soldout", order: cancelled };
  }
  return { outcome: "paid", order: claimed };
}

export async function handleFailure(tranId, status) {
  const order = await Order.findOne({ tranId });
  if (!order) return null;
  if (order.status === "pending") {
    await Order.updateOne({ _id: order._id, status: "pending" }, { $set: { status: "failed" } });
    await recordPayment(order, { status });
  }
  return order;
}

async function recordPayment(order, { status, valId = "", cardType = "" }) {
  try {
    await Payment.create({
      orderId: order._id,
      batchId: order.batchId,
      tranId: order.tranId,
      valId: valId || "",
      amount: order.totalAmount,
      currency: "BDT",
      status,
      cardType: cardType || "",
      buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail,
      cropName: order.cropName,
      batchTitle: order.batchTitle,
    });
  } catch (err) {
    if (err.code !== 11000) throw err; // already recorded
  }
}

export const myPayments = (email) => Payment.find({ buyerEmail: email }).sort({ createdAt: -1 }).lean();
