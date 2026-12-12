import mongoose from "mongoose";
import PriceRequest from "../models/PriceRequest.js";

/**
 * Orders are always placed against an admin-approved price request.
 * Items, prices and the total come from that request on the server; anything
 * the browser sends for them is ignored.
 */

export class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const REQUIRED_ADDRESS_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "street",
  "city",
  "state",
  "zipcode",
  "country",
  "phone",
];

/** Keep only the known address fields, as trimmed strings. */
export const sanitizeAddress = (address) => {
  if (!address || typeof address !== "object") {
    throw new OrderError("Delivery address is required");
  }
  const clean = {};
  for (const field of REQUIRED_ADDRESS_FIELDS) {
    const value = address[field];
    clean[field] = typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
  }
  const missing = REQUIRED_ADDRESS_FIELDS.filter((f) => !clean[f]);
  if (missing.length) {
    throw new OrderError(`Address is missing: ${missing.join(", ")}`);
  }
  return clean;
};

/** Build order items and total (in rupees) from an approved price request. */
export const buildOrderFromRequest = (priceRequest) => {
  const items = priceRequest.items.map((item) => {
    const price = Number(item.price);
    const quantity = Number(item.quantity);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
      throw new OrderError("This price request has invalid prices. Please contact support.");
    }
    return {
      productId: item.productId,
      size: item.size || "-",
      quantity,
      price,
    };
  });
  if (items.length === 0) {
    throw new OrderError("This price request has no items");
  }
  // Work in paise to avoid floating point drift.
  const amountInPaise = items.reduce((sum, i) => sum + Math.round(i.price * 100) * i.quantity, 0);
  return { items, amount: amountInPaise / 100, amountInPaise };
};

/** Load a price request that belongs to the user and is approved (not yet ordered). */
export const loadApprovedRequest = async (priceRequestId, userId) => {
  if (!priceRequestId || !mongoose.isValidObjectId(priceRequestId)) {
    throw new OrderError("A valid price request is required");
  }
  const priceRequest = await PriceRequest.findById(priceRequestId);
  if (!priceRequest || String(priceRequest.userId) !== String(userId)) {
    throw new OrderError("Price request not found", 404);
  }
  if (priceRequest.status === "completed") {
    throw new OrderError("An order has already been placed for this price request");
  }
  if (priceRequest.status !== "approved") {
    throw new OrderError("This price request is not approved yet");
  }
  return priceRequest;
};

/**
 * Atomically move the request from approved to completed, so two concurrent
 * checkouts cannot both place an order for it. Returns false if it lost the race.
 */
export const claimRequest = async (priceRequestId, userId) => {
  const claimed = await PriceRequest.findOneAndUpdate(
    { _id: priceRequestId, userId, status: "approved" },
    { status: "completed" },
    { new: true }
  );
  return Boolean(claimed);
};

/** Undo claimRequest when the order could not be saved. */
export const releaseRequest = async (priceRequestId) => {
  await PriceRequest.updateOne(
    { _id: priceRequestId, status: "completed" },
    { status: "approved" }
  );
};
