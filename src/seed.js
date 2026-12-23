// Usage: npm run seed -- operator1@mail.com operator2@mail.com [buyer@mail.com]
// Register the accounts on the website first (as Operator / User), then run this.
import mongoose from "mongoose";
import { primaryClientUrl } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { User } from "./modules/user/user.model.js";
import { Crop } from "./modules/crop/crop.model.js";
import { Batch } from "./modules/batch/batch.model.js";
import { Order } from "./modules/order/order.model.js";
import { Payment } from "./modules/payment/payment.model.js";

const [op1Email, op2Email, buyerEmail] = process.argv.slice(2).map((e) => e?.toLowerCase());
if (!op1Email || !op2Email) {
  console.log("Usage: npm run seed -- <operator1-email> <operator2-email> [buyer-email]");
  process.exit(1);
}

// Crop pictures ship with the client (public/crops), so they never depend on a third-party image site.
const img = (tag) => `${primaryClientUrl().replace(/\/$/, "")}/crops/${tag}.svg`;
const DAY = 86400000;
const days = (n) => new Date(Date.now() + n * DAY);

const CROPS = [
  ["Himsagar Mango", "Fruit", "mango", "May - July", "Sweet, fibre-free mango from Rajshahi."],
  ["Lychee", "Fruit", "lychee", "May - June", "Juicy Bombai lychee."],
  ["Brinjal", "Vegetable", "eggplant", "All year", "Fresh purple brinjal."],
  ["Red Spinach", "Vegetable", "spinach", "Winter", "Tender leafy red spinach."],
  ["Miniket Rice", "Rice & Grain", "rice", "Nov - Dec", "Polished short-grain Miniket rice."],
  ["Hilsa", "Fish", "fish", "Aug - Oct", "River hilsa, caught fresh."],
  ["Sundarban Honey", "Honey & Dairy", "honey", "Mar - May", "Raw forest honey."],
  ["Green Chilli", "Spice", "chili", "All year", "Hot green chilli."],
  ["Turmeric", "Spice", "turmeric", "Jan - Mar", "Dried turmeric, strong colour."],
];

await connectDB();

const [op1, op2] = await Promise.all([User.findOne({ email: op1Email }), User.findOne({ email: op2Email })]);
if (!op1 || !op2) {
  console.log("Both operator accounts must be registered first.");
  process.exit(1);
}
await User.updateOne({ _id: op1._id }, { $set: { role: "operator", isVerified: true, farmName: op1.farmName || "Rakib Agro Farm", district: op1.district || "Feni" } });
await User.updateOne({ _id: op2._id }, { $set: { role: "operator", isVerified: true, farmName: op2.farmName || "Green Delta Farm", district: op2.district || "Rajshahi" } });
const ops = [await User.findById(op1._id).lean(), await User.findById(op2._id).lean()];

// Clean previous seed data only
await Order.deleteMany({ tranId: /^SEED-/ });
await Payment.deleteMany({ tranId: /^SEED-/ });
await Batch.deleteMany({ operatorEmail: { $in: [op1Email, op2Email] }, description: /\[seed\]/ });

const crops = {};
for (const [name, category, tag, season, description] of CROPS) {
  crops[name] = await Crop.findOneAndUpdate({ name }, { $set: { name, category, image: img(tag), season, description, isActive: true } }, { upsert: true, new: true });
}

// [crop, operatorIdx, district, harvestOffsetDays, totalKg, availableKg, price, minKg, delivery, status]
const PLAN = [
  ["Himsagar Mango", 1, "Rajshahi", "2027-06-10", 2000, 1500, 120, 5, 120, "open"], // exactly the spec example: 2,000 kg, 10 June, BDT 120/kg
  ["Lychee", 1, "Dinajpur", 20, 300, 300, 150, 3, 100, "open"],
  ["Brinjal", 0, "Feni", 6, 200, 150, 45, 2, 60, "open"],
  ["Red Spinach", 0, "Comilla", 4, 120, 90, 30, 2, 50, "open"],
  ["Miniket Rice", 1, "Naogaon", 30, 2000, 1750, 68, 10, 150, "open"],
  ["Hilsa", 0, "Chandpur", 9, 150, 60, 1450, 1, 200, "open"],
  ["Sundarban Honey", 1, "Khulna", 15, 80, 55, 620, 1, 100, "open"],
  ["Green Chilli", 0, "Bogura", 7, 100, 100, 110, 2, 70, "open"],
  ["Turmeric", 1, "Pabna", 25, 250, 0, 180, 5, 90, "open"], // sold out
  ["Himsagar Mango", 0, "Chapai Nawabganj", 3, 400, 220, 90, 5, 110, "dispatched"],
  ["Miniket Rice", 0, "Kushtia", -10, 1000, 0, 66, 10, 140, "delivered"],
  ["Lychee", 1, "Dinajpur", 10, 200, 200, 145, 3, 100, "cancelled"],
];

const batches = [];
for (const [crop, o, district, off, total, avail, price, min, delivery, status] of PLAN) {
  const c = crops[crop];
  const op = ops[o];
  batches.push(
    await Batch.create({
      cropId: c._id, cropName: c.name, category: c.category,
      title: `${district} ${c.name} - harvest batch`,
      description: `Fresh ${c.name} from ${district}, packed straight from the farm. ${c.description} [seed]`,
      image: c.image, district,
      harvestDate: typeof off === "string" ? new Date(off) : days(off), totalKg: total, availableKg: avail,
      pricePerKg: price, minOrderKg: min, deliveryCharge: delivery, status,
      operatorName: op.name, operatorEmail: op.email, farmName: op.farmName,
    })
  );
}

if (buyerEmail) {
  const buyer = await User.findOne({ email: buyerEmail }).lean();
  if (buyer) {
    let n = 0;
    for (const b of batches) {
      const sold = b.totalKg - b.availableKg;
      if (sold <= 0 && b.status !== "cancelled") continue;
      const qty = b.status === "cancelled" ? 5 : Math.min(sold, 10);
      const total = qty * b.pricePerKg + b.deliveryCharge;
      const tranId = `SEED-${Date.now()}-${n++}`;
      const orderStatus = b.status === "open" ? "confirmed" : b.status;
      const order = await Order.create({
        batchId: b._id, batchTitle: b.title, cropName: b.cropName, image: b.image, harvestDate: b.harvestDate,
        operatorEmail: b.operatorEmail, farmName: b.farmName,
        buyerName: buyer.name, buyerEmail: buyer.email, buyerPhone: "01712345678",
        deliveryAddress: "House 12, Road 3, Town Centre", deliveryDistrict: buyer.district || "Dhaka",
        quantityKg: qty, pricePerKg: b.pricePerKg, deliveryCharge: b.deliveryCharge, totalAmount: total,
        status: orderStatus, paymentStatus: b.status === "cancelled" ? "refund_pending" : "paid", tranId,
      });
      await Payment.create({
        orderId: order._id, batchId: b._id, tranId, valId: `SEEDVAL${n}`, amount: total, currency: "BDT",
        status: "VALID", cardType: "VISA-Dutch Bangla", buyerEmail: buyer.email, operatorEmail: b.operatorEmail,
        cropName: b.cropName, batchTitle: b.title,
      });
    }
    console.log(`Created ${n} paid demo orders for ${buyerEmail}`);
  } else console.log(`Buyer ${buyerEmail} not found, skipped demo orders`);
}

console.log(`Seeded ${CROPS.length} crops and ${batches.length} batches. Both operators are verified.`);
await mongoose.disconnect();
