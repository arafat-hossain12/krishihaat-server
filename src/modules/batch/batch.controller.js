import { asyncHandler } from "../../utils/asyncHandler.js";
import * as service from "./batch.service.js";

export const list = asyncHandler(async (req, res) => res.json(await service.listBatches(req.query)));
export const getOne = asyncHandler(async (req, res) => res.json(await service.getBatch(req.params.id)));

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createBatch(req.user, req.body));
});
export const update = asyncHandler(async (req, res) => {
  res.json(await service.updateBatch(req.params.id, req.user, req.body));
});
export const remove = asyncHandler(async (req, res) => {
  await service.deleteBatch(req.params.id, req.user);
  res.json({ message: "Batch deleted" });
});
export const changeStatus = asyncHandler(async (req, res) => {
  res.json(await service.changeStatus(req.params.id, req.user, req.body?.status));
});
export const orders = asyncHandler(async (req, res) => {
  res.json(await service.batchOrders(req.params.id, req.user));
});

export const myBatches = asyncHandler(async (req, res) => res.json(await service.myBatches(req.user.email)));
export const stats = asyncHandler(async (req, res) => res.json(await service.operatorStats(req.user.email)));
