// Order statuses as stored by the backend, with customer-facing labels.
export const ORDER_STATUS_LABELS = {
  processing: "Order placed",
  packing: "Packing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const orderStatusLabel = (status) =>
  ORDER_STATUS_LABELS[status] || String(status || "").replace(/_/g, " ");

// Tailwind classes for a small status dot.
export const orderStatusDot = (status) =>
  ({
    processing: "bg-yellow-500",
    packing: "bg-amber-500",
    shipped: "bg-blue-500",
    out_for_delivery: "bg-indigo-500",
    delivered: "bg-green-500",
    cancelled: "bg-red-500",
  })[status] || "bg-gray-500";

// Tailwind classes for a status badge.
export const orderStatusBadge = (status) =>
  ({
    processing: "bg-yellow-100 text-yellow-800",
    packing: "bg-amber-100 text-amber-800",
    shipped: "bg-blue-100 text-blue-800",
    out_for_delivery: "bg-indigo-100 text-indigo-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  })[status] || "bg-gray-100 text-gray-800";
