// models/Order.js
import mongoose from "mongoose";

export const ORDER_STATUSES = [
  "processing",
  "packing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

// Older orders were saved with the admin panel's display labels.
const LEGACY_STATUS = {
  "order placed": "processing",
  packing: "packing",
  shipped: "shipped",
  "out for delivery": "out_for_delivery",
  delivered: "delivered",
};

export const normalizeOrderStatus = (status) => {
  if (!status) return "processing";
  if (ORDER_STATUSES.includes(status)) return status;
  return LEGACY_STATUS[String(status).toLowerCase()] || "processing";
};

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  size: { type: String, required: true },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true },
});

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [orderItemSchema],
    amount: { type: Number, required: true },
    address: { type: Object, required: true },
    paymentMethod: { 
      type: String, 
      required: true,
      enum: ["COD", "razorpay", "stripe"],
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    razorpayOrderId: { type: String, required: false },
    // unique + sparse: one Razorpay payment can only ever create one order
    razorpayPaymentId: { type: String, required: false, unique: true, sparse: true },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "processing",
    },
    viewedByAdmin: {
      type: Boolean,
      default: false,
    },
    priceRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PriceRequest",
    },
  },
  { timestamps: true }
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export default Order;
