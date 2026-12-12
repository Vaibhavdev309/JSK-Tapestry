import mongoose from "mongoose";

const priceRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "completed"], // Add completed status
      default: "pending",
    },
    viewedByAdmin: {
      type: Boolean,
      default: false,
    },
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: Number,
        size: String, // Add size field
        price: Number,
      },
    ],

    rejectionReason: { type: String, required: false },

    totalAmount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const PriceRequest = mongoose.model("PriceRequest", priceRequestSchema);
export default PriceRequest;
