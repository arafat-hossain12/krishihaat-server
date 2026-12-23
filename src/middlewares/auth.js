import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { HttpError } from "../utils/HttpError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../modules/user/user.model.js";

// Reads "Authorization: Bearer <token>", verifies the JWT and loads the user.
// The role always comes from the database, never from the token.
export const verifyToken = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Unauthorized: token missing");

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, "Unauthorized: invalid or expired token");
  }

  const email = typeof payload.email === "string" ? payload.email : null;
  if (!email) throw new HttpError(401, "Unauthorized: invalid token");

  const user = await User.findOne({ email }).lean();
  if (!user) throw new HttpError(401, "Unauthorized: user not found");

  req.user = {
    id: String(user._id),
    email: user.email,
    name: user.name,
    image: user.image || "",
    role: user.role || "user",
    phone: user.phone || "",
    district: user.district || "",
    address: user.address || "",
    farmName: user.farmName || "",
    isVerified: Boolean(user.isVerified),
  };
  next();
});

const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, `Forbidden: ${roles.join(" / ")} access only`));
    }
    next();
  };

const requireVerified = (req, res, next) => {
  if (!req.user.isVerified) {
    return next(new HttpError(403, "Your operator account is waiting for admin verification"));
  }
  next();
};

// Use as: router.get("/path", ...verifyAdmin, handler)
export const verifyUser = [verifyToken, requireRole("user")];
export const verifyOperator = [verifyToken, requireRole("operator")];
export const verifyVerifiedOperator = [verifyToken, requireRole("operator"), requireVerified];
export const verifyAdmin = [verifyToken, requireRole("admin")];
