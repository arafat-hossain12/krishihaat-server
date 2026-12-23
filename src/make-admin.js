// Usage: npm run make-admin -- you@example.com
// Promotes an already-registered account to admin (admins cannot self-register).
import mongoose from "mongoose";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { User } from "./modules/user/user.model.js";

const email = process.argv[2];
if (!email) {
  console.log("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

await connectDB();
const user = await User.findOneAndUpdate({ email: email.toLowerCase() }, { $set: { role: "admin", isVerified: true } }, { new: true });
console.log(user ? `${user.email} is now an admin` : `No account found for ${email}. Register it on the website first.`);
await mongoose.disconnect();
process.exit(user ? 0 : 1);
