import mongoose from "mongoose";

// BetterAuth (client) creates and owns the "user" collection. This model reads and
// updates the same documents and adds our extra fields. strict:false keeps the
// fields BetterAuth manages (emailVerified, updatedAt, ...) untouched.
const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, index: true },
    image: String,
    role: { type: String, enum: ["user", "operator", "admin"], default: "user" },
    phone: { type: String, default: "" },
    district: { type: String, default: "" },
    address: { type: String, default: "" },
    farmName: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    createdAt: Date,
  },
  { collection: "user", strict: false, versionKey: false }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
