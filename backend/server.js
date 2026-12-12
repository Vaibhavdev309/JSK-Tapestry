import express from "express";
import cors from "cors";
import cron from "node-cron";
import "dotenv/config";
import connectDB from "./config/mongodb.js";
import { Server } from "socket.io";
import connectCloudinary from "./config/cloudinary.js";
import userRouter from "./routes/userRoute.js";
import productRouter from "./routes/productRouter.js";
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";
import chatRouter from "./routes/chatRoute.js";
import messageRouter from "./routes/messageRoute.js";
import priceRequestRouter from "./routes/priceRequestRouter.js";
import paymentRouter from "./routes/paymentRoute.js";
import contactRouter from "./routes/contactRoute.js";
import adminRouter from "./routes/adminRoute.js";
import categoryRouter from "./routes/categoryRoute.js";
import mongoose from "mongoose";
import chatModel from "./models/chatModel.js";
import { resolveToken } from "./utils/authToken.js";

const app = express();
const port = process.env.PORT || 4000;
connectDB();
connectCloudinary();

app.use(express.json());

// CORS: an origin is allowed by exact match on its hostname, never by substring
// (so "krishnatapestry.com.evil.io" does not pass).
const isAllowedOrigin = (origin) => {
  if (!origin) return true; // mobile apps, curl, server-to-server
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  const host = url.hostname;
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd && (host === "localhost" || host === "127.0.0.1")) return true;

  const explicit = [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ]
    .map((o) => (o || "").trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (explicit.includes(origin.replace(/\/$/, ""))) return true;

  if (isProd && url.protocol === "https:") {
    if (host === "krishnatapestry.com" || host.endsWith(".krishnatapestry.com")) return true;
    // Vercel preview/production deployments
    if (host.endsWith(".vercel.app")) return true;
  }
  return false;
};

const corsOrigin = (origin, callback) => {
  if (isAllowedOrigin(origin)) return callback(null, true);
  callback(new Error("Not allowed by CORS"));
};

const corsOptions = {
  origin: corsOrigin,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "token"],
};

app.use(cors(corsOptions));

// Register routes
app.use("/api/user", userRouter);
app.use("/api/product", productRouter);
app.use("/api/cart", cartRouter);
app.use("/api/order", orderRouter);
app.use("/api/chat", chatRouter);
app.use("/api/message", messageRouter);
app.use("/api/price-requests", priceRequestRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/contact", contactRouter);
app.use("/api/admin", adminRouter);
app.use("/api/category", categoryRouter);

// Log registered routes on startup
console.log("✅ Routes registered:");
console.log("  - /api/user (profile, change-password, address management)");
console.log("  - /api/product");
console.log("  - /api/cart");
console.log("  - /api/order");
console.log("  - /api/chat");
console.log("  - /api/message");
console.log("  - /api/price-requests");
console.log("  - /api/payment (razorpay create-order, verify, key)");
console.log("  - /api/contact (submit, admin: list, update, delete)");
console.log("  - /api/admin (counts)");
console.log("  - /api/category (list, create, update, delete, manage subcategories)");

// Errors thrown by middleware (bad JSON, upload limits, CORS) as JSON.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || (err.name === "MulterError" ? 400 : 500);
  const message =
    err.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 10 MB)" : err.message || "Server error";
  res.status(status).json({ success: false, message });
});

app.get("/", (req, res) => {
  res.send("API working");
});

// Lightweight endpoint for cron/uptime ping – backend active rakhne ke liye (Render free tier sleep nahi karega)
app.get("/api/health", (req, res) => {
  res.status(200).json({ ok: true, ts: Date.now() });
});

const server = app.listen(port, "0.0.0.0", () => {
  console.log("🚀 Server started on port : " + port);
  console.log("📡 Server accessible at: http://localhost:" + port);
  console.log("🌐 API endpoint: http://localhost:" + port + "/api");

  // node-cron: jab server chal raha ho tab har 14 min apne aap /api/health hit karo (Render free tier sleep delay)
  // Note: Jab server bilkul so jaaye (cold) tab ye nahi chalega; us case me bahar se ek ping (cron-job.org etc.) chahiye
  const backendUrl = process.env.RENDER_EXTERNAL_URL || process.env.BACKEND_PUBLIC_URL;
  if (backendUrl && process.env.NODE_ENV === "production") {
    const healthUrl = `${backendUrl.replace(/\/$/, "")}/api/health`;
    cron.schedule("*/14 * * * *", async () => {
      const now = new Date().toISOString();
      console.log("⏰ [node-cron] Running self-ping at", now);
      try {
        const res = await fetch(healthUrl);
        if (res.ok) {
          console.log("✅ [node-cron] Self-ping OK at", now, "| Backend active rakha gaya");
        } else {
          console.log("⚠️ [node-cron] Self-ping got status", res.status, "at", now);
        }
      } catch (err) {
        console.log("❌ [node-cron] Self-ping fail at", now, "|", err?.message || err);
      }
    });
    console.log("⏰ [node-cron] Setup done – har 14 min self-ping chalega →", healthUrl);
  }
});

const io = new Server(server, {
  pingTimeout: 60000,
  cors: { origin: corsOrigin, credentials: true },
});
// Controllers emit chat events through this (see messageController).
app.set("io", io);

// Every socket must present a valid login token (sent as auth.token).
io.use(async (socket, next) => {
  try {
    socket.data.identity = await resolveToken(socket.handshake.auth?.token);
    next();
  } catch (err) {
    next(new Error("Not authorized"));
  }
});

io.on("connection", (socket) => {
  const { isAdmin, userId } = socket.data.identity;
  // Rooms are chosen by the server from the token, never by the client.
  socket.join(isAdmin ? "admin" : `user:${userId}`);
  socket.emit("connection");

  // Kept for older clients; the room was already joined above.
  socket.on("setup", () => socket.emit("connection"));

  socket.on("join chat", async (room) => {
    try {
      const chatId = String(room || "");
      if (!mongoose.isValidObjectId(chatId)) return;
      if (!isAdmin) {
        const chat = await chatModel.findById(chatId).select("userId").lean();
        if (!chat || String(chat.userId) !== userId) return;
      }
      socket.join(chatId);
    } catch (e) {
      console.error("join chat:", e?.message);
    }
  });

  // Messages are broadcast by the server after they are saved (POST
  // /api/message/send). Client-sent "new Message" events are ignored so nobody
  // can inject fake messages into a room.

  // Typing indicators: only relayed into rooms the socket has joined, and
  // tagged with the chat id so clients can show them for the right chat.
  const relayTyping = (event) => (chatId) => {
    const room = String(chatId || "");
    if (room && socket.rooms.has(room)) {
      socket.to(room).emit(event, { chatId: room });
    }
  };
  socket.on("typing", relayTyping("typing"));
  socket.on("stop typing", relayTyping("stop typing"));
});
