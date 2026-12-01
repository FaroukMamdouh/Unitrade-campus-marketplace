const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    targetKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    authorKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    stars: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      default: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
    },
    dateLabel: {
      type: String,
      default: "اليوم",
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);