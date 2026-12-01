const express = require("express");
const Review = require("../models/Review");

const router = express.Router();

// جلب تقييمات بائع أو مستخدم معين
router.get("/", async (req, res) => {
  try {
    const targetKey = (req.query.targetKey || "").trim().toLowerCase();
    if (!targetKey) {
      return res.status(400).json({ message: "targetKey is required." });
    }

    const reviews = await Review.find({ targetKey }).sort({ createdAt: -1 });
    return res.json(reviews);
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
});

// إضافة تقييم جديد لبائع آخر (يمنع تقييم النفس)
router.post("/", async (req, res) => {
  try {
    const targetKey = (req.body.targetKey || "").trim().toLowerCase();
    const author = (req.body.author || "طالب UniTrade").trim();
    const authorKey = (req.body.authorKey || "student").trim().toLowerCase();
    const comment = (req.body.comment || "").trim();
    const numericStars = Math.min(5, Math.max(1, Number(req.body.stars) || 5));

    if (!targetKey || !comment) {
      return res
        .status(400)
        .json({ message: "targetKey and comment are required." });
    }

    if (authorKey && authorKey === targetKey) {
      return res
        .status(403)
        .json({ message: "You cannot review your own profile." });
    }

    const created = await Review.create({
      targetKey,
      author,
      authorKey: authorKey || "student",
      stars: numericStars,
      comment,
      dateLabel: req.body.dateLabel || "اليوم",
    });

    return res.status(201).json(created);
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
});

// حذف تقييم كتبه المستخدم الحالي فقط
router.delete("/:id", async (req, res) => {
  try {
    const requesterKey = (req.query.authorKey || req.body?.authorKey || "")
      .trim()
      .toLowerCase();

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Review not found." });
    }

    if (requesterKey && review.authorKey !== requesterKey) {
      return res
        .status(403)
        .json({ message: "You can only delete your own review." });
    }

    await Review.findByIdAndDelete(req.params.id);
    return res.json({ message: "Review deleted successfully." });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;