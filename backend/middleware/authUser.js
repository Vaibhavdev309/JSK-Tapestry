import { resolveToken } from "../utils/authToken.js";

// Customer-only routes. Sets req.body.userId from the token, overriding
// anything the client sent.
const authUser = async (req, res, next) => {
  try {
    const identity = await resolveToken(req.headers?.token);
    if (identity.isAdmin) {
      return res.status(401).json({ success: false, message: "Not authorized" });
    }
    req.body = req.body || {};
    req.body.userId = identity.userId;
    req.isAdmin = false;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: error.message || "Not authorized" });
  }
};

export default authUser;
