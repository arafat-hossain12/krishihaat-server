import { User } from "./user.model.js";
import { HttpError } from "../../utils/HttpError.js";
import { text, imageUrl, phone, district } from "../../utils/validate.js";

const publicFields = "name email image role phone district address farmName isVerified createdAt";

export async function getProfile(email) {
  const user = await User.findOne({ email }).select(publicFields).lean();
  if (!user) throw new HttpError(404, "User not found");
  return user;
}

// Email and role are read-only here. Farm name is only saved for operators.
export async function updateProfile(authUser, body) {
  const update = {
    name: text(body.name, "Name", { min: 2, max: 60 }),
    image: imageUrl(body.image, "Photo", { required: false }),
    phone: phone(body.phone, "Phone"),
    district: district(body.district),
    address: text(body.address, "Address", { min: 5, max: 250 }),
  };
  if (authUser.role === "operator") {
    update.farmName = text(body.farmName, "Farm name", { min: 3, max: 80 });
  }
  const user = await User.findOneAndUpdate(
    { email: authUser.email },
    { $set: { ...update, updatedAt: new Date() } },
    { new: true }
  )
    .select(publicFields)
    .lean();
  return user;
}
