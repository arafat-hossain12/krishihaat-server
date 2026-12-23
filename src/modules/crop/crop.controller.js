import { asyncHandler } from "../../utils/asyncHandler.js";
import * as service from "./crop.service.js";

export const listActive = asyncHandler(async (req, res) => res.json(await service.listActive()));
export const listAll = asyncHandler(async (req, res) => res.json(await service.listAll()));

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await service.createCrop(req.body));
});

export const update = asyncHandler(async (req, res) => {
  res.json(await service.updateCrop(req.params.id, req.body));
});

export const remove = asyncHandler(async (req, res) => {
  await service.removeCrop(req.params.id);
  res.json({ message: "Crop deleted" });
});
