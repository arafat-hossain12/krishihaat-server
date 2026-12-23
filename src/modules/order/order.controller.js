import { asyncHandler } from "../../utils/asyncHandler.js";
import * as service from "./order.service.js";

export const place = asyncHandler(async (req, res) => res.status(201).json(await service.placeOrder(req.user, req.body)));
export const mine = asyncHandler(async (req, res) => res.json(await service.myOrders(req.user.email)));
export const stats = asyncHandler(async (req, res) => res.json(await service.userStats(req.user.email)));
export const byTran = asyncHandler(async (req, res) => res.json(await service.orderByTran(req.params.tranId, req.user.email)));
