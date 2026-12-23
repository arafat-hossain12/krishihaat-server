import { asyncHandler } from "../../utils/asyncHandler.js";
import * as service from "./admin.service.js";

export const users = asyncHandler(async (req, res) => res.json(await service.listUsers()));
export const verify = asyncHandler(async (req, res) => res.json(await service.setVerified(req.params.id, req.body?.isVerified)));
export const batches = asyncHandler(async (req, res) => res.json(await service.listBatches()));
export const payments = asyncHandler(async (req, res) => res.json(await service.listPayments()));
export const stats = asyncHandler(async (req, res) => res.json(await service.stats()));
