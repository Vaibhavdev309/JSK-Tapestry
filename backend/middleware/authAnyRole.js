import { resolveToken } from "../utils/authToken.js";

// Routes used by both the admin panel and customers (chat messages).
// The role comes from the token only; a client-sent `isAdmin` flag is ignored.
const authAnyRole = async (req, res, next) => {
  try {
    const identity = await resolveToken(req.headers?.token);
    req.body = req.body || {};
    req.isAdmin = identity.isAdmin;
    if (identity.isAdmin) {
      delete req.body.userId;
    } else {
      req.body.userId = identity.userId;
    }
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: error.message || "Not authorized" });
  }
};

export default authAnyRole;
