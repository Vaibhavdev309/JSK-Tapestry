import mongoose from "mongoose";
import messageModel from "../models/messageModel.js";
import chatModel from "../models/chatModel.js";
import { getBotReply } from "../utils/chatBot.js";
import { sendChatMessageNotificationEmail } from "../utils/emailService.js";

const MAX_MESSAGE_LENGTH = 2000;

/** Load a chat the requester may write to: admin → any chat, customer → only their own. */
const loadOwnChat = async (req, chatId) => {
  if (!chatId || !mongoose.isValidObjectId(chatId)) return null;
  const chat = await chatModel.findById(chatId);
  if (!chat) return null;
  if (!req.isAdmin && String(chat.userId) !== String(req.body.userId)) return null;
  return chat;
};

/**
 * Push a saved message to everyone in the chat room, and refresh the
 * recipient's unread count. Only the server emits these events.
 */
const broadcast = async (req, message) => {
  const io = req.app.get("io");
  if (!io) return;
  const room = String(message.chatId);
  io.to(room).emit("message received", message);

  if (message.sender === "bot") return;
  const count = await messageModel
    .countDocuments({ chatId: message.chatId, sender: message.sender, read: false })
    .catch(() => 0);
  const payload = { chatId: room, count };
  if (message.sender === "user") {
    io.to("admin").emit("unread update", payload);
  } else {
    io.to(room).emit("unread update", payload);
  }
};

const sendMessage = async (req, res) => {
  try {
    const { chatId } = req.body;
    const content = typeof req.body.content === "string" ? req.body.content.trim() : "";
    const isAdmin = req.isAdmin === true; // from the token, never from the body
    if (!chatId || !content) {
      return res
        .status(400)
        .json({ success: false, message: "Chat ID and content are required" });
    }
    if (content.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters)`,
      });
    }

    const chat = await loadOwnChat(req, chatId);
    if (!chat) {
      return res
        .status(404)
        .json({ success: false, message: "Chat not found" });
    }

    const sender = isAdmin ? "admin" : "user";
    const newMessage = await messageModel.create({
      chatId: chat._id,
      content,
      sender,
      read: false,
    });

    chat.latestMessage = newMessage._id;
    chat.updatedAt = Date.now();
    await chat.save();

    let botReplyMessage = null;
    if (!isAdmin) {
      const chatWithUser = await chatModel.findById(chat._id).populate("userId", "name email");
      const user = chatWithUser?.userId;
      sendChatMessageNotificationEmail({
        userName: user?.name,
        userEmail: user?.email,
        content,
        chatId: String(chat._id),
      }).catch((err) => console.error("Chat notification email error:", err?.message));

      const botText = getBotReply(content);
      if (botText) {
        botReplyMessage = await messageModel.create({
          chatId: chat._id,
          content: botText,
          sender: "bot",
          read: true,
        });
        chat.latestMessage = botReplyMessage._id;
        chat.updatedAt = Date.now();
        await chat.save();
      }
    }

    await broadcast(req, newMessage);
    if (botReplyMessage) await broadcast(req, botReplyMessage);

    res.json({
      success: true,
      message: newMessage,
      ...(botReplyMessage && { botReply: botReplyMessage }),
    });
  } catch (error) {
    console.error("Send message error:", error?.message);
    res.status(500).json({ success: false, message: "Could not send message" });
  }
};

const allMessages = async (req, res) => {
  try {
    const messages = await messageModel
      .find({ chatId: req.params.chatId })
      .sort({ createdAt: 1 });
    res.json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const markMessagesRead = async (req, res) => {
  try {
    const { chatId } = req.body;
    const chat = await loadOwnChat(req, chatId);
    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }
    // Only mark as read the messages from the other party (recipient's view)
    const fromOther = req.isAdmin ? "user" : "admin";
    await messageModel.updateMany(
      { chatId: chat._id, sender: fromOther, read: false },
      { $set: { read: true } }
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getUnreadCount = async (req, res) => {
  try {
    // Admin: unread = messages from user; user: unread = messages from admin
    const fromOther = req.isAdmin ? "user" : "admin";
    const count = await messageModel.countDocuments({
      chatId: req.params.chatId,
      sender: fromOther,
      read: false,
    });
    res.json({ success: true, count });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { sendMessage, allMessages, markMessagesRead, getUnreadCount };
