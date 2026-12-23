import { Router } from "express";
import { verifyOperator, verifyVerifiedOperator } from "../../middlewares/auth.js";
import * as controller from "./batch.controller.js";

// Mounted at /api/batches
export const batchRouter = Router();

batchRouter.get("/", controller.list);
batchRouter.get("/:id", controller.getOne);
batchRouter.post("/", ...verifyVerifiedOperator, controller.create);
batchRouter.patch("/:id", ...verifyVerifiedOperator, controller.update);
batchRouter.delete("/:id", ...verifyOperator, controller.remove);
batchRouter.patch("/:id/status", ...verifyVerifiedOperator, controller.changeStatus);
batchRouter.get("/:id/orders", ...verifyOperator, controller.orders);

// Mounted at /api/operator
export const operatorRouter = Router();

operatorRouter.get("/batches", ...verifyOperator, controller.myBatches);
operatorRouter.get("/stats", ...verifyOperator, controller.stats);
