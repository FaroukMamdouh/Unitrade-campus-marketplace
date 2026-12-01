const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

// جلب المنتجات (الكل أو حسب ownerEmail)
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.ownerEmail) {
      filter.ownerEmail = req.query.ownerEmail.trim().toLowerCase();
    }
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: "تعذر جلب المنتجات", error: err.message });
  }
});

// إضافة منتج جديد
router.post("/", async (req, res) => {
  try {
    const {
      title,
      price,
      condition,
      category,
      description,
      ownerEmail,
      ownerName,
      image
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "اسم المنتج مطلوب" });
    }

    const created = await Product.create({
      title: title.trim(),
      price: (price || "750 EGP").trim(),
      condition: (condition || "حالة جيدة").trim(),
      category: (category || "other").trim(),
      description: (description || "").trim(),
      ownerEmail: (ownerEmail || "guest").trim().toLowerCase(),
      ownerName: (ownerName || "طالب UniTrade").trim(),
      image: image || ""
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ message: "تعذر إضافة المنتج", error: err.message });
  }
});

// تعديل منتج
router.put("/:id", async (req, res) => {
  try {
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      return res.status(404).json({ message: "المنتج غير موجود" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "تعذر تعديل المنتج", error: err.message });
  }
});

// حذف منتج
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "المنتج غير موجود" });
    }
    res.json({ message: "تم حذف المنتج", id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: "تعذر حذف المنتج", error: err.message });
  }
});

module.exports = router;