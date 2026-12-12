import express from "express";
import {
  sendMessage,
  allMessages,
  markMessagesRead,
  getUnreadCount,
} from "../controllers/messageController.js";
import authAnyRole from "../middleware/authAnyRole.js";
import authChatParticipant from "../middleware/authChatParticipant.js";

const messageRouter = express.Router();


messageRouter.post("/send", authAnyRole, sendMessage);
messageRouter.post("/mark-read", authAnyRole, markMessagesRead);
// More specific route first so /unread/:chatId is not matched by /:chatId
messageRouter.get("/unread/:chatId", authChatParticipant, getUnreadCount);
messageRouter.get("/:chatId", authChatParticipant, allMessages);

export default messageRouter;
