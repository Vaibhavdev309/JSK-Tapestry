import mongoose from "mongoose";
import userModel from "../models/userModel.js";

const MAX_QTY = 999;

// itemId and size become object keys, so only accept a product id and a short
// size label that is not a special key ("__proto__", "$set", ...).
const validKeys = (itemId, size) =>
  mongoose.isValidObjectId(itemId) &&
  typeof size === "string" &&
  size.length >= 1 &&
  size.length <= 50 &&
  !size.startsWith("$") &&
  !["__proto__", "constructor", "prototype"].includes(size);

const loadCart = async (userId) => {
  const user = await userModel.findById(userId).select("cartData");
  if (!user) return null;
  return { user, cartData: { ...(user.cartData || {}) } };
};

const addTocart = async (req, res) => {
  try {
    const { userId, itemId, size } = req.body;
    if (!validKeys(itemId, size)) {
      return res.status(400).json({ success: false, message: "Invalid item" });
    }
    const loaded = await loadCart(userId);
    if (!loaded) return res.status(404).json({ success: false, message: "User not found" });
    const { cartData } = loaded;
    const sizes = { ...(cartData[itemId] || {}) };
    sizes[size] = Math.min((sizes[size] || 0) + 1, MAX_QTY);
    cartData[itemId] = sizes;
    await userModel.findByIdAndUpdate(userId, { cartData });
    res.json({ success: true, message: "Item added to cart" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCart = async (req, res) => {
  try {
    const { userId, itemId, size } = req.body;
    const quantity = Number(req.body.quantity);
    if (!validKeys(itemId, size) || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QTY) {
      return res.status(400).json({ success: false, message: "Invalid cart update" });
    }
    const loaded = await loadCart(userId);
    if (!loaded) return res.status(404).json({ success: false, message: "User not found" });
    const { cartData } = loaded;
    // The item may not be in the server cart yet (e.g. merged from a guest cart).
    const sizes = { ...(cartData[itemId] || {}) };
    if (quantity === 0) {
      delete sizes[size];
    } else {
      sizes[size] = quantity;
    }
    if (Object.keys(sizes).length === 0) {
      delete cartData[itemId];
    } else {
      cartData[itemId] = sizes;
    }
    await userModel.findByIdAndUpdate(userId, { cartData });
    res.json({ success: true, message: "Cart updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getUserCart = async (req, res) => {
  try {
    const loaded = await loadCart(req.body.userId);
    if (!loaded) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, cartData: loaded.cartData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { addTocart, updateCart, getUserCart };
