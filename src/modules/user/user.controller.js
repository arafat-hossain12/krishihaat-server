import { asyncHandler } from "../../utils/asyncHandler.js";
import * as service from "./user.service.js";

export const getProfile = asyncHandler(async (req, res) => {
  res.json(await service.getProfile(req.user.email));
});

export const updateProfile = asyncHandler(async (req, res) => {
  res.json(await service.updateProfile(req.user, req.body));
});
