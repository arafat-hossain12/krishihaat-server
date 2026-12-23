import { asyncHandler } from "../../utils/asyncHandler.js";
import * as service from "./ai.service.js";

export const assistant = asyncHandler(async (req, res) => res.json(await service.assistant(req.body)));
export const describe = asyncHandler(async (req, res) => res.json(await service.describe(req.body)));
