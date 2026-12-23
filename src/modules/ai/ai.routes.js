import { Router } from "express";
import { verifyUser, verifyOperator } from "../../middlewares/auth.js";
import * as controller from "./ai.controller.js";

const router = Router();

// The shopping assistant is a buyer feature (verifyUser). The Gemini key never leaves the server.
router.post("/assistant", ...verifyUser, controller.assistant);
router.post("/describe", ...verifyOperator, controller.describe);

export default router;
