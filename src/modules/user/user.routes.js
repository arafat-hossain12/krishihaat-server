import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.js";
import * as controller from "./user.controller.js";

const router = Router();

router.get("/", verifyToken, controller.getProfile);
router.patch("/", verifyToken, controller.updateProfile);

export default router;
