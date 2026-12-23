import { Router } from "express";
import { verifyUser } from "../../middlewares/auth.js";
import * as controller from "./payment.controller.js";

// Mounted at /api/payment  (gateway callbacks, always POST)
export const callbackRouter = Router();
for (const [name, handler] of [["success", controller.success], ["fail", controller.fail], ["cancel", controller.cancel]]) {
  callbackRouter.post(`/${name}/:tranId`, handler);
}

// Mounted at /api/payments
export const paymentRouter = Router();
paymentRouter.get("/my", ...verifyUser, controller.mine);
