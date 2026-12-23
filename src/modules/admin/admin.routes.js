import { Router } from "express";
import { verifyAdmin } from "../../middlewares/auth.js";
import * as controller from "./admin.controller.js";

const router = Router();
router.use(...verifyAdmin);

router.get("/stats", controller.stats);
router.get("/users", controller.users);
router.patch("/users/:id/verify", controller.verify);
router.get("/batches", controller.batches);
router.get("/payments", controller.payments);

export default router;
