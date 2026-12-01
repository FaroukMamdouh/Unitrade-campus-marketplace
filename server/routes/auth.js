const express = require("express");
const User = require("../models/User");

const router = express.Router();

// إنشاء حساب جديد
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, faculty, avatar } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered." });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      faculty: (faculty || "لم يتم تحديد الكلية بعد").trim(),
      avatar: typeof avatar === "string" ? avatar : "",
    });

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        fullName: user.name,
        email: user.email,
        role: user.role,
        faculty: user.faculty,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// تسجيل الدخول
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || user.password !== password) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    res.json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        fullName: user.name,
        email: user.email,
        role: user.role,
        faculty: user.faculty || "لم يتم تحديد الكلية بعد",
        avatar: user.avatar || "",
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// تحديث بيانات البروفايل (الاسم، الكلية، الصورة) في قاعدة البيانات
router.put("/profile", async (req, res) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const updateFields = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) {
      updateFields.name = req.body.name.trim();
    } else if (typeof req.body.fullName === "string" && req.body.fullName.trim()) {
      updateFields.name = req.body.fullName.trim();
    }
    if (typeof req.body.faculty === "string") {
      updateFields.faculty = req.body.faculty.trim();
    }
    if (typeof req.body.avatar === "string") {
      updateFields.avatar = req.body.avatar;
    }

    const updatedUser = await User.findOneAndUpdate(
      { email },
      { $set: updateFields },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({
      message: "Profile updated successfully",
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        fullName: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        faculty: updatedUser.faculty || "لم يتم تحديد الكلية بعد",
        avatar: updatedUser.avatar || "",
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;