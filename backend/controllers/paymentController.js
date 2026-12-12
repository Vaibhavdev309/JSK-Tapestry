import Razorpay from "razorpay";
import crypto from "crypto";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import {
  OrderError,
  sanitizeAddress,
  buildOrderFromRequest,
  loadApprovedRequest,
  claimRequest,
  releaseRequest,
} from "../utils/priceRequestOrder.js";

// Initialize Razorpay instance (lazy initialization)
let razorpay = null;

const getRazorpayInstance = () => {
  if (!razorpay) {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    
    if (!keyId || !keySecret) {
      console.error("❌ Razorpay credentials not found in environment variables");
      console.error("Key ID present:", !!keyId);
      console.error("Key Secret present:", !!keySecret);
      return null;
    }

    // Validate key format (should start with rzp_test_ or rzp_live_)
    if (!keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) {
      console.error("❌ Invalid Razorpay Key ID format. Should start with 'rzp_test_' or 'rzp_live_'");
      return null;
    }

    try {
      razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });
      console.log("✅ Razorpay instance initialized with key:", keyId.substring(0, 12) + "...");
    } catch (error) {
      console.error("❌ Error initializing Razorpay:", error);
      console.error("Error details:", error.message);
      return null;
    }
  }
  return razorpay;
};

const sendOrderError = (res, error, fallback) => {
  if (error instanceof OrderError) {
    return res.status(error.status).json({ success: false, message: error.message });
  }
  console.error(`❌ [RAZORPAY] ${fallback}:`, error);
  return res.status(500).json({ success: false, message: fallback });
};

// Constant-time comparison of two hex signatures.
const signaturesMatch = (expected, received) => {
  if (typeof received !== "string") return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Create Razorpay order. The amount is taken from the user's approved price
// request on the server; any amount the browser sends is ignored.
export const createRazorpayOrder = async (req, res) => {
  try {
    const { userId, priceRequestId } = req.body;

    const priceRequest = await loadApprovedRequest(priceRequestId, userId);
    const { amountInPaise } = buildOrderFromRequest(priceRequest);

    if (amountInPaise < 100) {
      return res.status(400).json({ success: false, message: "Minimum order amount is ₹1" });
    }

    const razorpayInstance = getRazorpayInstance();
    if (!razorpayInstance) {
      return res.status(500).json({
        success: false,
        message: "Payment gateway not configured. Please check Razorpay credentials.",
      });
    }

    // Receipt max 40 chars
    const receiptId = `rcpt_${Date.now()}_${String(userId).slice(-8)}`.slice(0, 40);

    let razorpayOrder;
    try {
      razorpayOrder = await razorpayInstance.orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt: receiptId,
        // verify reads these back from Razorpay, so they cannot be tampered with
        notes: {
          userId: String(userId),
          priceRequestId: String(priceRequest._id),
        },
      });
    } catch (razorpayError) {
      console.error("❌ Razorpay API error:", razorpayError?.error || razorpayError?.message);
      return res.status(502).json({
        success: false,
        message: razorpayError.error?.description || "Failed to create payment order",
      });
    }

    res.json({
      success: true,
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        key: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    sendOrderError(res, error, "Failed to create payment order");
  }
};

// Verify Razorpay payment and create the order.
export const verifyRazorpayPayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, address, userId } = req.body;
  let claimedRequestId = null;
  try {
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: "Payment details are required" });
    }

    // 1. Signature proves this payment belongs to this Razorpay order.
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    if (!signaturesMatch(generatedSignature, razorpay_signature)) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    // 2. Retries of an already-recorded payment return the existing order.
    const existing = await orderModel.findOne({ razorpayPaymentId: razorpay_payment_id });
    if (existing) {
      if (String(existing.userId) !== String(userId)) {
        return res.status(400).json({ success: false, message: "Payment verification failed" });
      }
      return res.json({ success: true, message: "Order already placed", orderId: existing._id });
    }

    const razorpayInstance = getRazorpayInstance();
    if (!razorpayInstance) {
      return res.status(500).json({ success: false, message: "Payment gateway not configured" });
    }

    // 3. Read the order and payment back from Razorpay, the source of truth.
    let rzOrder, payment;
    try {
      [rzOrder, payment] = await Promise.all([
        razorpayInstance.orders.fetch(razorpay_order_id),
        razorpayInstance.payments.fetch(razorpay_payment_id),
      ]);
    } catch (error) {
      console.error("❌ Error fetching from Razorpay:", error?.error || error?.message);
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }

    if (rzOrder.notes?.userId !== String(userId)) {
      return res.status(403).json({ success: false, message: "This payment belongs to another account" });
    }
    if (payment.order_id !== razorpay_order_id) {
      return res.status(400).json({ success: false, message: "Payment verification failed" });
    }
    if (payment.status !== "captured" && payment.status !== "authorized") {
      return res.status(400).json({ success: false, message: "Payment not successful" });
    }
    if (Number(payment.amount) !== Number(rzOrder.amount) || payment.currency !== "INR") {
      console.error("❌ Payment amount mismatch", { paid: payment.amount, expected: rzOrder.amount });
      return res.status(400).json({ success: false, message: "Payment amount mismatch. Please contact support." });
    }

    // 4. Rebuild items and total from the approved price request and check the
    //    amount Razorpay actually charged matches it.
    const cleanAddress = sanitizeAddress(address);
    const priceRequest = await loadApprovedRequest(rzOrder.notes?.priceRequestId, userId);
    const { items, amount, amountInPaise } = buildOrderFromRequest(priceRequest);
    if (amountInPaise !== Number(payment.amount)) {
      console.error("❌ Paid amount does not match price request", {
        paid: payment.amount,
        expected: amountInPaise,
      });
      return res.status(400).json({ success: false, message: "Payment amount mismatch. Please contact support." });
    }

    if (!(await claimRequest(priceRequest._id, userId))) {
      // A concurrent retry of this same payment may have just saved the order.
      const raced = await orderModel.findOne({ razorpayPaymentId: razorpay_payment_id });
      if (raced) {
        return res.json({ success: true, message: "Order already placed", orderId: raced._id });
      }
      return res.status(409).json({
        success: false,
        message: "An order was already placed for this price request. Please contact support about this payment.",
      });
    }
    claimedRequestId = priceRequest._id;

    const newOrder = await orderModel.create({
      userId,
      items,
      amount,
      address: cleanAddress,
      paymentMethod: "razorpay",
      paymentStatus: "paid",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: "processing",
      priceRequest: priceRequest._id,
    });

    await userModel.findByIdAndUpdate(userId, { cartData: {} });

    res.json({
      success: true,
      message: "Payment successful and order placed",
      orderId: newOrder._id,
    });
  } catch (error) {
    if (claimedRequestId) await releaseRequest(claimedRequestId).catch(() => {});
    // Duplicate key on razorpayPaymentId: a concurrent request already saved it.
    if (error?.code === 11000) {
      const existing = await orderModel.findOne({ razorpayPaymentId: razorpay_payment_id }).catch(() => null);
      if (existing) {
        return res.json({ success: true, message: "Order already placed", orderId: existing._id });
      }
    }
    sendOrderError(res, error, "Failed to verify payment");
  }
};

// Get Razorpay key (for frontend)
export const getRazorpayKey = async (req, res) => {
  try {
    if (!process.env.RAZORPAY_KEY_ID) {
      return res.status(500).json({
        success: false,
        message: "Payment gateway not configured",
      });
    }

    res.json({
      success: true,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
