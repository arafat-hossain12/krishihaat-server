import mongoose from "mongoose";
import { Crop } from "./crop.model.js";
import { Batch } from "../batch/batch.model.js";
import { CATEGORIES } from "../../config/constants.js";
import { HttpError } from "../../utils/HttpError.js";
import { bad, text, imageUrl } from "../../utils/validate.js";

function parseCrop(body) {
  if (!CATEGORIES.includes(body.category)) bad(`Category must be one of: ${CATEGORIES.join(", ")}`);
  return {
    name: text(body.name, "Name", { min: 2, max: 60 }),
    category: body.category,
    image: imageUrl(body.image, "Image"),
    season: text(body.season, "Season", { max: 40, required: false }),
    description: text(body.description, "Description", { max: 300, required: false }),
    ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
  };
}

const notFound = () => new HttpError(404, "Crop not found");

export const listActive = () => Crop.find({ isActive: true }).sort({ name: 1 }).lean();
export const listAll = () => Crop.find().sort({ createdAt: -1 }).lean();

export async function createCrop(body) {
  return Crop.create(parseCrop(body));
}

export async function updateCrop(id, body) {
  if (!mongoose.isValidObjectId(id)) throw notFound();
  const crop = await Crop.findByIdAndUpdate(id, { $set: parseCrop(body) }, { new: true, runValidators: true });
  if (!crop) throw notFound();
  return crop;
}

export async function removeCrop(id) {
  if (!mongoose.isValidObjectId(id)) throw notFound();
  if (await Batch.exists({ cropId: id })) {
    throw new HttpError(409, "This crop is used by batches and cannot be deleted. Deactivate it instead.");
  }
  const crop = await Crop.findByIdAndDelete(id);
  if (!crop) throw notFound();
}
