const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    price: { type: String, default: "750 EGP", trim: true },
    condition: { type: String, default: "حالة جيدة", trim: true },
    category: { type: String, default: "other", trim: true },
    description: { type: String, default: "", trim: true },
    ownerEmail: { type: String, default: "guest", trim: true },
    ownerName: { type: String, default: "طالب UniTrade", trim: true },
    image: { type: String, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);