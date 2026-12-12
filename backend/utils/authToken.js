import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";

/**
 * Verify a login token and say who it belongs to.
 * Returns { isAdmin: true } for the admin, { isAdmin: false, userId } for a
 * customer, or throws. Customer tokens issued before user.sessionsValidAfter
 * (set when an account is recovered) are rejected.
 */
export const resolveToken = async (token) => {
  if (!token || typeof token !== "string") throw new Error("Not authorized");
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (decoded?.role === "admin") return { isAdmin: true };

  if (!decoded?.id) throw new Error("Not authorized");
  const user = await userModel.findById(decoded.id).select("sessionsValidAfter").lean();
  if (!user) throw new Error("Account not found. Please login again.");
  if (user.sessionsValidAfter) {
    const validAfterSec = Math.floor(new Date(user.sessionsValidAfter).getTime() / 1000);
    if (!decoded.iat || decoded.iat < validAfterSec) {
      throw new Error("Session expired. Please login again.");
    }
  }
  return { isAdmin: false, userId: String(decoded.id) };
};
