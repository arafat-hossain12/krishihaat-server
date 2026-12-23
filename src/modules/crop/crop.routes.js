import { Router } from "express";
import { verifyAdmin } from "../../middlewares/auth.js";
import * as controller from "./crop.controller.js";

const router = Router();

router.get("/", controller.listActive); // public: active crops for dropdowns and the home page
router.get("/all", ...verifyAdmin, controller.listAll); // admin: includes inactive crops
router.post("/", ...verifyAdmin, controller.create);
router.patch("/:id", ...verifyAdmin, controller.update);
router.delete("/:id", ...verifyAdmin, controller.remove);

export default router;
