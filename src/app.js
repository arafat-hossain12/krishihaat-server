import express from "express";
import cors from "cors";
import { config } from "./config/index.js";
import { notFound, errorHandler } from "./middlewares/errorHandler.js";
import userRoutes from "./modules/user/user.routes.js";
import cropRoutes from "./modules/crop/crop.routes.js";
import { batchRouter, operatorRouter } from "./modules/batch/batch.routes.js";
import orderRoutes from "./modules/order/order.routes.js";
import { callbackRouter, paymentRouter } from "./modules/payment/payment.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";

export const app = express();

const allowed = new Set([...config.clientUrls, "http://localhost:3000"]);
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowed.has(origin)),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true })); // SSLCommerz posts form data to the callbacks

app.get("/", (req, res) => res.json({ message: "KrishiHaat API is running" }));

app.use("/api/users/me", userRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/batches", batchRouter);
app.use("/api/operator", operatorRouter);
app.use("/api/orders", orderRoutes);
app.use("/api/payment", callbackRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/ai", aiRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);
