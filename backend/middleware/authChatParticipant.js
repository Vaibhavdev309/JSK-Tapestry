import mongoose from "mongoose";
import chatModel from "../models/chatModel.js";
import { resolveToken } from "../utils/authToken.js";

/**
 * Protects GET /api/message/:chatId and GET /api/message/unread/:chatId.
 * Allows the admin (any chat) or the customer who owns the chat.
 */
const authChatParticipant = async (req, res, next) => {
  let identity;
  try {
    identity = await resolveToken(req.headers?.token);
  } catch (err) {
    return res.status(401).json({ success: false, message: err.message || "Not authorized" });
  }
  try {
    const chatId = req.params.chatId;
    if (!chatId || !mongoose.isValidObjectId(chatId)) {
      return res.status(400).json({ success: false, message: "Chat ID required" });
    }
    req.isAdmin = identity.isAdmin;
    if (identity.isAdmin) return next();

    const chat = await chatModel.findById(chatId).select("userId").lean();
    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }
    if (String(chat.userId) !== identity.userId) {
      return res.status(403).json({ success: false, message: "Not allowed to access this chat" });
    }
    return next();
  } catch (err) {
    return res.status(500).json({ success: false, message: "Could not load chat" });
  }
};

export default authChatParticipant;
