const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 5000;
const DB_FILE = path.join(__dirname, "data.json");

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// قراءة وكتابة البيانات في ملف JSON محلي على السيرفر
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = { users: [], products: [], reviews: [], resetCodes: {} };
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      resetCodes: parsed.resetCodes && typeof parsed.resetCodes === "object" ? parsed.resetCodes : {}
    };
  } catch {
    return { users: [], products: [], reviews: [], resetCodes: {} };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

// =======================
// 1. مسارات المصادقة Auth
// =======================

// إنشاء حساب جديد: POST /api/auth/register
app.post("/api/auth/register", (req, res) => {
  const { fullName, name, email, password, faculty } = req.body || {};
  const resolvedName = (fullName || name || "").trim();
  const cleanEmail = (email || "").trim().toLowerCase();

  if (!resolvedName || !cleanEmail || !password) {
    return res.status(400).json({ message: "يرجى إدخال الاسم والبريد الإلكتروني وكلمة المرور." });
  }

  const db = readDB();
  const exists = db.users.some((u) => u.email.toLowerCase() === cleanEmail);
  if (exists) {
    return res.status(409).json({ message: "هذا البريد الإلكتروني مسجل بالفعل." });
  }

  const newUser = {
    id: String(Date.now()),
    fullName: resolvedName,
    name: resolvedName,
    username: cleanEmail.split("@")[0],
    email: cleanEmail,
    password,
    faculty: (faculty || "لم يتم تحديد الكلية بعد").trim(),
    memberSince: "2026",
    avatar: ""
  };

  db.users.push(newUser);
  writeDB(db);

  return res.status(201).json({
    message: "تم إنشاء حسابك بنجاح!",
    user: sanitizeUser(newUser),
    token: `token-${newUser.id}`
  });
});

// تسجيل الدخول: POST /api/auth/login
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const identifier = (email || "").trim().toLowerCase();

  if (!identifier || !password) {
    return res.status(400).json({ message: "أدخل البريد الإلكتروني وكلمة المرور." });
  }

  const db = readDB();
  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() === identifier ||
      (u.username && u.username.toLowerCase() === identifier) ||
      (u.fullName && u.fullName.toLowerCase() === identifier)
  );

  if (!user || user.password !== password) {
    return res.status(401).json({ message: "البريد الإلكتروني أو كلمة المرور غير صحيحة." });
  }

  return res.json({
    message: "تم تسجيل الدخول بنجاح!",
    user: sanitizeUser(user),
    token: `token-${user.id}`
  });
});

// تحديث الملف الشخصي: PUT /api/auth/profile
app.put("/api/auth/profile", (req, res) => {
  const { email, name, fullName, faculty, avatar } = req.body || {};
  const cleanEmail = (email || "").trim().toLowerCase();

  if (!cleanEmail) {
    return res.status(400).json({ message: "البريد الإلكتروني مطلوب لتحديث الحساب." });
  }

  const db = readDB();
  const idx = db.users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (idx === -1) {
    return res.status(404).json({ message: "المستخدم غير موجود." });
  }

  const updatedName = (fullName || name || db.users[idx].fullName).trim();
  db.users[idx] = {
    ...db.users[idx],
    fullName: updatedName,
    name: updatedName,
    faculty: faculty !== undefined ? faculty.trim() : db.users[idx].faculty,
    avatar: avatar !== undefined ? avatar : db.users[idx].avatar
  };

  writeDB(db);
  return res.json({
    message: "تم تحديث بيانات الحساب.",
    user: sanitizeUser(db.users[idx])
  });
});

// طلب رمز استعادة كلمة المرور: POST /api/auth/forgot-password
app.post("/api/auth/forgot-password", (req, res) => {
  const identifier = (req.body?.email || "").trim().toLowerCase();
  if (!identifier) {
    return res.status(400).json({ message: "أدخل البريد الإلكتروني أو اسم المستخدم." });
  }

  const db = readDB();
  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() === identifier ||
      (u.username && u.username.toLowerCase() === identifier)
  );

  if (!user) {
    return res.status(404).json({ message: "الحساب غير موجود." });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.resetCodes[user.email.toLowerCase()] = code;
  writeDB(db);

  return res.json({
    message: `تم إرسال رمز التحقق. الرمز التجريبي: ${code}`,
    code
  });
});

// تأكيد رمز الاستعادة وتغيير كلمة المرور: POST /api/auth/reset-password
app.post("/api/auth/reset-password", (req, res) => {
  const { email, code, newPassword } = req.body || {};
  const identifier = (email || "").trim().toLowerCase();

  const db = readDB();
  const idx = db.users.findIndex(
    (u) =>
      u.email.toLowerCase() === identifier ||
      (u.username && u.username.toLowerCase() === identifier)
  );

  if (idx === -1) {
    return res.status(404).json({ message: "الحساب غير موجود." });
  }

  const userKey = db.users[idx].email.toLowerCase();
  if (!code || db.resetCodes[userKey] !== String(code).trim()) {
    return res.status(400).json({ message: "رمز التحقق غير صحيح." });
  }

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل." });
  }

  db.users[idx].password = newPassword;
  delete db.resetCodes[userKey];
  writeDB(db);

  return res.json({ message: "تم تحديث كلمة المرور بنجاح." });
});

// ===========================
// 2. مسارات المنتجات Products
// ===========================

// جلب المنتجات (الكل أو حسب صاحب الإعلان): GET /api/products
app.get("/api/products", (req, res) => {
  const { ownerEmail } = req.query;
  const db = readDB();

  if (ownerEmail) {
    const key = String(ownerEmail).trim().toLowerCase();
    const filtered = db.products.filter(
      (p) => (p.ownerEmail || "").trim().toLowerCase() === key
    );
    return res.json(filtered);
  }

  return res.json(db.products);
});

// إضافة منتج جديد: POST /api/products
app.post("/api/products", (req, res) => {
  const { title, price, condition, description, category, ownerEmail, ownerName, ownerFaculty, image } =
    req.body || {};

  if (!title || !String(title).trim()) {
    return res.status(400).json({ message: "اسم المنتج مطلوب." });
  }

  const db = readDB();
  const newProduct = {
    _id: String(Date.now()),
    id: String(Date.now()),
    title: String(title).trim(),
    price: (price || "750 EGP").trim(),
    condition: (condition || "حالة جيدة").trim(),
    description: (description || "").trim(),
    category: (category || "other").trim(),
    ownerEmail: (ownerEmail || "").trim().toLowerCase(),
    ownerName: (ownerName || "طالب UniTrade").trim(),
    ownerFaculty: (ownerFaculty || "طالب جامعي").trim(),
    image: image || "",
    createdAt: new Date().toISOString()
  };

  db.products.unshift(newProduct);
  writeDB(db);

  return res.status(201).json(newProduct);
});

// تعديل منتج: PUT /api/products/:id
app.put("/api/products/:id", (req, res) => {
  const targetId = String(req.params.id);
  const db = readDB();
  const idx = db.products.findIndex(
    (p) => String(p._id) === targetId || String(p.id) === targetId
  );

  if (idx === -1) {
    return res.status(404).json({ message: "المنتج غير موجود." });
  }

  db.products[idx] = {
    ...db.products[idx],
    ...req.body,
    _id: db.products[idx]._id,
    id: db.products[idx].id
  };

  writeDB(db);
  return res.json(db.products[idx]);
});

// حذف منتج: DELETE /api/products/:id
app.delete("/api/products/:id", (req, res) => {
  const targetId = String(req.params.id);
  const db = readDB();
  const beforeLen = db.products.length;

  db.products = db.products.filter(
    (p) => String(p._id) !== targetId && String(p.id) !== targetId
  );

  if (db.products.length === beforeLen) {
    return res.status(404).json({ message: "المنتج غير موجود." });
  }

  writeDB(db);
  return res.json({ message: "تم حذف المنتج بنجاح." });
});

// ============================
// 3. مسارات التقييمات Reviews
// ============================

// جلب تقييمات بائع معين: GET /api/reviews?targetKey=...
app.get("/api/reviews", (req, res) => {
  const targetKey = String(req.query.targetKey || "").trim().toLowerCase();
  const db = readDB();

  if (!targetKey) {
    return res.json(db.reviews);
  }

  const list = db.reviews.filter(
    (r) => (r.targetKey || "").trim().toLowerCase() === targetKey
  );
  return res.json(list);
});

// إضافة تقييم جديد: POST /api/reviews
app.post("/api/reviews", (req, res) => {
  const { targetKey, author, authorKey, stars, comment, dateLabel } = req.body || {};

  if (!targetKey || !comment || !String(comment).trim()) {
    return res.status(400).json({ message: "بيانات التقييم غير مكتملة." });
  }

  const db = readDB();
  const newReview = {
    _id: String(Date.now()),
    id: String(Date.now()),
    targetKey: String(targetKey).trim().toLowerCase(),
    author: (author || "طالب UniTrade").trim(),
    authorKey: (authorKey || "student").trim().toLowerCase(),
    stars: Math.min(5, Math.max(1, Number(stars) || 5)),
    comment: String(comment).trim(),
    dateLabel: dateLabel || "اليوم"
  };

  db.reviews.unshift(newReview);
  writeDB(db);

  return res.status(201).json(newReview);
});

// حذف تقييم: DELETE /api/reviews/:id
app.delete("/api/reviews/:id", (req, res) => {
  const targetId = String(req.params.id);
  const authorKey = String(req.query.authorKey || "").trim().toLowerCase();
  const db = readDB();

  const target = db.reviews.find(
    (r) => String(r._id) === targetId || String(r.id) === targetId
  );
  if (!target) {
    return res.status(404).json({ message: "التقييم غير موجود." });
  }

  if (authorKey && target.authorKey && target.authorKey !== authorKey) {
    return res.status(403).json({ message: "غير مسموح بحذف هذا التقييم." });
  }

  db.reviews = db.reviews.filter(
    (r) => String(r._id) !== targetId && String(r.id) !== targetId
  );
  writeDB(db);

  return res.json({ message: "تم حذف التقييم." });
});

app.listen(PORT, () => {
  console.log(`UniTrade server running on http://localhost:${PORT}`);
});