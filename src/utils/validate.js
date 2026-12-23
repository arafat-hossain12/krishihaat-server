import { HttpError } from "./HttpError.js";
import { DISTRICTS } from "../config/constants.js";

export const bad = (message) => {
  throw new HttpError(400, message);
};

export function text(value, field, { min = 1, max = 500, required = true } = {}) {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) {
    if (required) bad(`${field} is required`);
    return "";
  }
  if (v.length < min) bad(`${field} must be at least ${min} characters`);
  if (v.length > max) bad(`${field} must be at most ${max} characters`);
  return v;
}

export function wholeNumber(value, field, { min = 1, max = 1_000_000 } = {}) {
  const n = typeof value === "string" && value.trim() === "" ? NaN : Number(value);
  if (!Number.isInteger(n)) bad(`${field} must be a whole number`);
  if (n < min) bad(`${field} must be at least ${min}`);
  if (n > max) bad(`${field} is too large`);
  return n;
}

export function money(value, field, { min = 0, max = 10_000_000 } = {}) {
  const n = typeof value === "string" && value.trim() === "" ? NaN : Number(value);
  if (!Number.isFinite(n)) bad(`${field} must be a number`);
  if (n < min) bad(`${field} must be at least ${min}`);
  if (n > max) bad(`${field} is too large`);
  return Math.round(n * 100) / 100;
}

export function imageUrl(value, field = "Image", { required = true } = {}) {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) {
    if (required) bad(`${field} is required`);
    return "";
  }
  try {
    const u = new URL(v);
    if (!["http:", "https:"].includes(u.protocol)) throw new Error("protocol");
  } catch {
    bad(`${field} must be a valid image link (https://...)`);
  }
  return v;
}

export function phone(value, field = "Phone") {
  const v = text(value, field, { max: 20 }).replace(/[\s-]/g, "");
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(v)) bad("Enter a valid Bangladeshi mobile number, e.g. 01712345678");
  return v;
}

export function district(value, field = "District") {
  if (!DISTRICTS.includes(value)) bad(`${field} must be one of the 64 districts of Bangladesh`);
  return value;
}

export function futureDate(value, field) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) bad(`${field} must be a valid date`);
  if (d.getTime() <= Date.now()) bad(`${field} must be a future date`);
  return d;
}

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
