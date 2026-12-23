import mongoose from "mongoose";
import { config } from "./index.js";

export async function connectDB() {
  if (!config.mongoUri) throw new Error("MONGODB_URI is missing in the environment");
  await mongoose.connect(config.mongoUri, { dbName: config.dbName });
  console.log("MongoDB connected");
}
