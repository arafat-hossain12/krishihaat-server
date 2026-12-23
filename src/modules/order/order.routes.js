import { Router } from "express";
import { verifyUser } from "../../middlewares/auth.js";
import * as controller from "./order.controller.js";

const router = Router();

router.post("/", ...verifyUser, controller.place);
router.get("/my", ...verifyUser, controller.mine);
router.get("/stats", ...verifyUser, controller.stats);
router.get("/tran/:tranId", ...verifyUser, controller.byTran);

export default router;
