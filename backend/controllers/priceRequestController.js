import mongoose from "mongoose";
import PriceRequest from "../models/PriceRequest.js";
import productModel from "../models/productModel.js";
import userModel from "../models/userModel.js";
import { sendPriceRequestNotificationEmail } from "../utils/emailService.js";

// Create new price request
export const createPriceRequest = async (req, res) => {
  console.log("i am in createPriceRequest");
  try {
    const userId = req.body.userId;
    const user = await userModel.findById(userId).select("phone");
    if (!user?.phone) {
      return res.status(400).json({
        success: false,
        requiresMobile: true,
        message: "Please add your mobile number to request price approval.",
      });
    }

    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return res.status(400).json({ success: false, message: "Your cart is empty" });
    }
    const cleanItems = [];
    for (const item of items) {
      const quantity = Number(item?.quantity);
      if (!mongoose.isValidObjectId(item?.productId) || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ success: false, message: "Invalid item in cart" });
      }
      cleanItems.push({
        productId: item.productId,
        quantity,
        size: typeof item.size === "string" ? item.size.slice(0, 50) : "",
      });
    }
    const productCount = await productModel.countDocuments({
      _id: { $in: [...new Set(cleanItems.map((i) => String(i.productId)))] },
    });
    if (productCount !== new Set(cleanItems.map((i) => String(i.productId))).size) {
      return res.status(400).json({
        success: false,
        message: "Some products in your cart are no longer available",
      });
    }

    const priceRequest = new PriceRequest({
      userId: req.body.userId,
      items: cleanItems,
    });

    await priceRequest.save();

    const populatedRequest = await PriceRequest.findById(priceRequest._id)
      .populate("items.productId")
      .populate("userId", "name email");

    sendPriceRequestNotificationEmail(populatedRequest).catch((err) =>
      console.error("Price request notification email error:", err?.message)
    );

    res.status(201).json({
      success: true,
      message: "Price request created successfully",
      priceRequest: populatedRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get current user's latest price request
export const getCurrentRequest = async (req, res) => {
  console.log("i am in getCurrentRequest");
  try {
    const priceRequest = await PriceRequest.findOne({
      userId: req.body.userId,
      status: { $in: ["pending", "approved", "rejected"] },
    })
      .sort({ createdAt: -1 })
      .populate("items.productId")
      .populate("userId", "name email");
    if (!priceRequest) {
      return res.status(404).json({
        success: false,
        message: "No price request found",
      });
    }

    res.json({
      success: true,
      priceRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching price request",
      error: error.message,
    });
  }
};

export const getRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: "Price request not found" });
    }

    const priceRequest = await PriceRequest.findById(id)
      .populate("items.productId")
      .populate("userId", "name email");

    // Users may only read their own requests.
    if (!priceRequest || String(priceRequest.userId?._id ?? priceRequest.userId) !== String(req.body.userId)) {
      return res.status(404).json({
        success: false,
        message: "Price request not found",
      });
    }

    res.json({
      success: true,
      priceRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching price request",
      error: error.message,
    });
  }
};

export const getUserRequests = async (req, res) => {
  try {
    const requests = await PriceRequest.find({
      userId: req.body.userId,
      status: { $ne: "completed" }, // Exclude completed requests
    })
      .sort({ createdAt: -1 })
      .populate("items.productId")
      .populate("userId", "name email");

    res.json({ success: true, priceRequests: requests });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching price requests",
      error: error.message,
    });
  }
};

// Get all pending requests (admin)
export const deleteRequest = async (req, res) => {
  try {
    const request = await PriceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }
    console.log(request.userId.toString(), req.body.userId);
    if (request.userId.toString() !== String(req.body.userId)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to delete this request",
      });
    }
    if (request.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "This request already has an order and cannot be deleted",
      });
    }

    await PriceRequest.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Request deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const getAdminRequests = async (req, res) => {
  console.log("i cam here");
  try {
    const priceRequests = await PriceRequest.find({ status: "pending" })
      .populate("userId", "name email")
      .populate("items.productId")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      priceRequests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching price requests",
      error: error.message,
    });
  }
};

// Approve request with prices
export const approveRequest = async (req, res) => {
  console.log(" ia masdf");
  try {
    const { id } = req.params;
    const { prices } = req.body;

    if (!prices || Object.keys(prices).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide prices for all items",
      });
    }

    const priceRequest = await PriceRequest.findById(id);

    if (!priceRequest) {
      return res.status(404).json({
        success: false,
        message: "Price request not found",
      });
    }

    if (priceRequest.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This request has already been processed",
      });
    }

    // Every item needs a positive price, rounded to paise.
    const priced = priceRequest.items.map((item) => ({
      ...item.toObject(),
      price: Math.round(Number(prices[item.productId.toString()]) * 100) / 100,
    }));
    if (priced.some((item) => !Number.isFinite(item.price) || item.price <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a price greater than 0 for every item",
      });
    }
    priceRequest.items = priced;

    // Calculate total amount (in paise first to avoid floating point drift)
    priceRequest.totalAmount =
      priced.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100;

    priceRequest.status = "approved";
    await priceRequest.save();

    const populatedRequest = await PriceRequest.findById(id)
      .populate("items.productId")
      .populate("userId", "name email");

    res.json({
      success: true,
      message: "Price request approved successfully",
      priceRequest: populatedRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error approving price request",
      error: error.message,
    });
  }
};

// Reject price request
export const rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const priceRequest = await PriceRequest.findById(id);

    if (!priceRequest) {
      return res.status(404).json({
        success: false,
        message: "Price request not found",
      });
    }

    if (priceRequest.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This request has already been processed",
      });
    }

    priceRequest.status = "rejected";
    priceRequest.rejectionReason = reason;
    await priceRequest.save();

    const populatedRequest = await PriceRequest.findById(id)
      .populate("items.productId")
      .populate("userId", "name email");

    res.json({
      success: true,
      message: "Price request rejected successfully",
      priceRequest: populatedRequest,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error rejecting price request",
      error: error.message,
    });
  }
};
