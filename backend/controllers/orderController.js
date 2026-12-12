import orderModel, { ORDER_STATUSES, normalizeOrderStatus } from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import {
  OrderError,
  sanitizeAddress,
  buildOrderFromRequest,
  loadApprovedRequest,
  claimRequest,
  releaseRequest,
} from "../utils/priceRequestOrder.js";

const withNormalizedStatus = (order) => {
  const obj = order.toObject ? order.toObject() : order;
  return { ...obj, status: normalizeOrderStatus(obj.status) };
};

// Cash on delivery. Online payments create their order in paymentController.
const placeOrder = async (req, res) => {
  const { userId, address, paymentMethod = "COD", priceRequest: priceRequestId } = req.body;
  let claimed = false;
  try {
    if (paymentMethod !== "COD") {
      return res.status(400).json({
        success: false,
        message: "Use payment gateway endpoints for online payments",
      });
    }

    const cleanAddress = sanitizeAddress(address);
    const priceRequest = await loadApprovedRequest(priceRequestId, userId);
    // Items and amount come from the approved request, never from the browser.
    const { items, amount } = buildOrderFromRequest(priceRequest);

    claimed = await claimRequest(priceRequest._id, userId);
    if (!claimed) {
      throw new OrderError("An order has already been placed for this price request");
    }

    const newOrder = await orderModel.create({
      userId,
      items,
      amount,
      address: cleanAddress,
      paymentMethod: "COD",
      paymentStatus: "pending",
      status: "processing",
      priceRequest: priceRequest._id,
    });

    await userModel.findByIdAndUpdate(userId, { cartData: {} });

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      orderId: newOrder._id,
    });
  } catch (error) {
    if (claimed) await releaseRequest(priceRequestId).catch(() => {});
    if (error instanceof OrderError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error("❌ [PLACE ORDER] Error:", error);
    res.status(500).json({ success: false, message: "Order placement failed" });
  }
};

const allOrders = async (req, res) => {
  try {
    const orders = await orderModel
      .find({})
      .populate({ path: "items.productId", select: "name" })
      .sort({ createdAt: -1 });
    res.json({ success: true, orders: orders.map(withNormalizedStatus) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const userOrders = async (req, res) => {
  try {
    const orders = await orderModel
      .find({ userId: req.body.userId })
      .populate({
        path: "items.productId",
        select: "name image",
      })
      .sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      orders: orders.map(withNormalizedStatus),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
    }
    const order = await orderModel.findByIdAndUpdate(orderId, { status }, { new: true });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    res.json({ success: true, message: "Status updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { placeOrder, allOrders, userOrders, updateStatus };
