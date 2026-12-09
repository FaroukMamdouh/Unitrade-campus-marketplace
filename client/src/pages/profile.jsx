import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import "./theme.css";

const FALLBACK_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80";

function compressImage(file, maxWidth = 700, quality = 0.78) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve("");
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function Avatar({ name, avatar, size = 76, fontSize = "1.7rem" }) {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          flexShrink: 0,
        }}
      />
    );
  }
  const letter = (name || "U").trim().charAt(0).toUpperCase();
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #2563eb, #1e3a8a)",
        color: "#ffffff",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 800,
        fontSize,
        flexShrink: 0,
        userSelect: "none",
      }}
    >
      {letter}
    </div>
  );
}

export default function Profile({ isExternalSeller = false }) {
  const {
    user: authUser,
    setUser: setAuthUser,
    logout,
    apiUrl,
    showToast,
    cartCount,
    fetchCart,
  } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { sellerKey } = useParams();

  const avatarInputRef = useRef(null);
  const productImgInputRef = useRef(null);
  const dropdownRef = useRef(null);

  const currentUser = authUser || {
    name: "طالب UniTrade",
    fullName: "طالب UniTrade",
    email: "",
    role: "student",
    faculty: "لم يتم تحديد الكلية بعد",
    avatar: "",
  };

  const decodedKey = sellerKey ? decodeURIComponent(sellerKey).trim().toLowerCase() : "";
  const isOtherSeller = Boolean(
    isExternalSeller && decodedKey && decodedKey !== (currentUser.email || "").toLowerCase()
  );

  const profileOwnerKey = isOtherSeller
    ? decodedKey
    : (currentUser.email || "guest").trim().toLowerCase();

  const stateSeller = location.state?.sellerProfile || {};

  const [profileInfo, setProfileInfo] = useState({
    name: isOtherSeller
      ? stateSeller.fullName ||
        (decodedKey.includes("@") ? decodedKey.split("@")[0] : decodedKey || "بائع UniTrade")
      : currentUser.name || currentUser.fullName || "samah ahmed",
    email: isOtherSeller
      ? stateSeller.email || (decodedKey.includes("@") ? decodedKey : "")
      : currentUser.email || "",
    faculty: isOtherSeller
      ? stateSeller.faculty || "طالب جامعي"
      : currentUser.faculty || "لم يتم تحديد الكلية بعد",
    memberSince: "2026",
    avatar: isOtherSeller ? "" : currentUser.avatar || "",
  });

  useEffect(() => {
    if (isOtherSeller) {
      setProfileInfo({
        name:
          stateSeller.fullName ||
          (decodedKey.includes("@") ? decodedKey.split("@")[0] : decodedKey || "بائع UniTrade"),
        email: stateSeller.email || (decodedKey.includes("@") ? decodedKey : ""),
        faculty: stateSeller.faculty || "طالب جامعي",
        memberSince: "2026",
        avatar: "",
      });
    } else {
      setProfileInfo((prev) => ({
        ...prev,
        name: currentUser.name || currentUser.fullName || "samah ahmed",
        email: currentUser.email || "",
        faculty: currentUser.faculty || "لم يتم تحديد الكلية بعد",
        avatar: currentUser.avatar || "",
      }));
    }
  }, [
    isOtherSeller,
    decodedKey,
    stateSeller.fullName,
    stateSeller.email,
    stateSeller.faculty,
    currentUser.name,
    currentUser.fullName,
    currentUser.email,
    currentUser.faculty,
    currentUser.avatar,
  ]);

  const [activeTab, setActiveTab] = useState("listings");
  const [searchText, setSearchText] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    name: profileInfo.name,
    faculty: profileInfo.faculty,
    avatar: profileInfo.avatar,
  });

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    title: "",
    price: "750 EGP",
    condition: "حالة جيدة",
    category: "other",
    description: "",
    image: "",
  });

  const [products, setProducts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [messageInput, setMessageInput] = useState("");

  const [reviews, setReviews] = useState([]);
  const [reviewInput, setReviewInput] = useState({ stars: "5", comment: "" });
  const [menuOpen, setMenuOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const pRes = await fetch(
        `${apiUrl}/api/products?ownerEmail=${encodeURIComponent(profileOwnerKey)}`
      );
      if (pRes.ok) {
        const pData = await pRes.json();
        setProducts(Array.isArray(pData) ? pData : []);
      }
    } catch {}

    try {
      const rRes = await fetch(
        `${apiUrl}/api/reviews?targetKey=${encodeURIComponent(profileOwnerKey)}`
      );
      if (rRes.ok) {
        const rData = await rRes.json();
        setReviews(Array.isArray(rData) ? rData : []);
      }
    } catch {}

    if (!isOtherSeller && profileOwnerKey !== "guest") {
      try {
        const mRes = await fetch(
          `${apiUrl}/api/messages?recipientEmail=${encodeURIComponent(profileOwnerKey)}`
        );
        if (mRes.ok) {
          const mData = await mRes.json();
          setMessages(Array.isArray(mData) ? mData : []);
        }
      } catch {}
    } else {
      setMessages([]);
    }
  }, [apiUrl, profileOwnerKey, isOtherSeller]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (isOtherSeller) return;
    if (!currentUser.email) {
      showToast("يرجى تسجيل الدخول أولاً لحفظ التعديلات في قاعدة البيانات.", "error");
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": currentUser.email,
        },
        body: JSON.stringify({
          email: currentUser.email,
          name: editForm.name.trim() || profileInfo.name,
          faculty: editForm.faculty.trim() || profileInfo.faculty,
          avatar: editForm.avatar || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "تعذر تحديث بيانات الحساب.", "error");
        return;
      }

      const updated = { ...currentUser, ...(data.user || {}) };
      setAuthUser(updated);
      setProfileInfo((prev) => ({
        ...prev,
        name: updated.name,
        faculty: updated.faculty,
        avatar: updated.avatar || "",
      }));
      setIsEditingProfile(false);
      showToast("تم حفظ بيانات الحساب بنجاح.", "success");
    } catch {
      showToast("حدث خطأ أثناء الاتصال بالسيرفر.", "error");
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (isOtherSeller || !newProduct.title.trim()) return;

    try {
      const res = await fetch(`${apiUrl}/api/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": currentUser.email || profileOwnerKey,
        },
        body: JSON.stringify({
          title: newProduct.title.trim(),
          price: newProduct.price.trim() || "750 EGP",
          condition: newProduct.condition.trim() || "حالة جيدة",
          category: newProduct.category || "other",
          description: newProduct.description.trim(),
          ownerEmail: currentUser.email || profileOwnerKey,
          ownerName: profileInfo.name,
          image: newProduct.image || FALLBACK_PRODUCT_IMAGE,
        }),
      });
      const created = await res.json();
      if (!res.ok) {
        showToast(created.message || "تعذر نشر الإعلان.", "error");
        return;
      }

      setProducts((prev) => [created, ...prev]);
      setNewProduct({
        title: "",
        price: "750 EGP",
        condition: "حالة جيدة",
        category: "other",
        description: "",
        image: "",
      });
      setIsAddOpen(false);
      setActiveTab("listings");
      showToast("تم نشر الإعلان بنجاح.", "success");
    } catch {
      showToast("حدث خطأ أثناء نشر الإعلان.", "error");
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (isOtherSeller) return;
    try {
      const res = await fetch(`${apiUrl}/api/products/${productId}`, {
        method: "DELETE",
        headers: {
          "x-user-email": currentUser.email || profileOwnerKey,
        },
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => String(p._id) !== String(productId)));
        if (currentUser.email) {
          fetchCart(currentUser);
        }
        showToast("تم حذف الإعلان وإزالته من السلة.", "info");
      }
    } catch {
      showToast("تعذر حذف الإعلان.", "error");
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!isOtherSeller || !reviewInput.comment.trim()) return;
    if (!currentUser.email) {
      showToast("يرجى تسجيل الدخول أولاً لإضافة تقييم وتعليق.", "error");
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKey: profileOwnerKey,
          author: currentUser.name || "طالب UniTrade",
          authorKey: currentUser.email.toLowerCase(),
          stars: Number(reviewInput.stars) || 5,
          comment: reviewInput.comment.trim(),
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setReviews((prev) => [created, ...prev]);
        setReviewInput({ stars: "5", comment: "" });
        setActiveTab("reviews");
        showToast("تم تسجيل التقييم والتعليق بنجاح.", "success");
      }
    } catch {
      showToast("تعذر تسجيل التقييم.", "error");
    }
  };

  const handleSendMessageToOther = async (e) => {
    e.preventDefault();
    if (!isOtherSeller || !messageInput.trim()) return;
    if (!currentUser.email) {
      showToast("يرجى تسجيل الدخول أولاً لإرسال رسالة.", "error");
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/api/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": currentUser.email,
        },
        body: JSON.stringify({
          recipientEmail: profileOwnerKey,
          text: messageInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "تعذر إرسال الرسالة.", "error");
        return;
      }

      setMessageInput("");
      showToast("تم إرسال رسالتك إلى صاحب الصفحة بنجاح.", "success");
    } catch {
      showToast("تعذر الاتصال بالسيرفر.", "error");
    }
  };

  const handleReplyIncoming = async (e, targetMsg) => {
    e.preventDefault();
    if (isOtherSeller || !replyText.trim() || !targetMsg?._id) return;

    try {
      const res = await fetch(`${apiUrl}/api/messages/${targetMsg._id}/reply`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": currentUser.email,
        },
        body: JSON.stringify({ replyText: replyText.trim() }),
      });
      const updated = await res.json();
      if (!res.ok) {
        showToast(updated.message || "تعذر إرسال الرد.", "error");
        return;
      }

      setMessages((prev) =>
        prev.map((m) => (String(m._id) === String(targetMsg._id) ? updated : m))
      );
      setReplyText("");
      setReplyingId(null);
      showToast("تم حفظ الرد على الرسالة.", "success");
    } catch {
      showToast("تعذر الاتصال بالسيرفر.", "error");
    }
  };

  const avgRating =
    reviews.length === 0
      ? "جديد"
      : `${(
          reviews.reduce((sum, r) => sum + (Number(r.stars) || 5), 0) / reviews.length
        ).toFixed(1)} ★`;

  const visibleProducts = products.filter((p) =>
    (p.title || "").toLowerCase().includes(searchText.trim().toLowerCase())
  );

  return (
    <div dir="rtl" style={{ minHeight: "100vh", background: "#eef2f6" }}>
      <header
        style={{
          background: "#0f2342",
          color: "#ffffff",
          padding: "10px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap" }}>
          <Link
            to="/"
            style={{
              color: "#ffffff",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: "1.2rem",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span>UniTrade</span>
            <span>🎓</span>
          </Link>
          <Link to="/" style={{ color: "#e2e8f0", textDecoration: "none", fontWeight: 600 }}>
            الرئيسية
          </Link>
          <Link to="/profile" style={{ color: "#ffffff", textDecoration: "none", fontWeight: 700 }}>
            ملفي الشخصي
          </Link>
          <Link to="/cart" style={{ color: "#fbbf24", textDecoration: "none", fontWeight: 700 }}>
            السلة ({cartCount})
          </Link>
          {currentUser.role === "admin" && (
            <Link to="/admin" style={{ color: "#34d399", textDecoration: "none", fontWeight: 700 }}>
              لوحة الأدمن
            </Link>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              background: "#ffffff",
              color: "#0f172a",
              borderRadius: 999,
              padding: "5px 14px",
              display: "flex",
              alignItems: "center",
              gap: 8,
              minWidth: 210,
            }}
          >
            <span>🔍</span>
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="ابحث في الإعلانات..."
              style={{
                border: "none",
                outline: "none",
                width: "100%",
                fontFamily: "inherit",
                fontSize: "0.9rem",
              }}
            />
          </div>

          <div style={{ position: "relative" }} ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((p) => !p)}
              style={{
                background: "none",
                border: "none",
                color: "#fff",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              <Avatar
                name={currentUser.name}
                avatar={currentUser.avatar}
                size={36}
                fontSize="1rem"
              />
              <span>⌄</span>
            </button>

            {menuOpen && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: "115%",
                  background: "#ffffff",
                  color: "#0f172a",
                  borderRadius: 12,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.2)",
                  minWidth: 190,
                  padding: 8,
                  zIndex: 50,
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  style={{ padding: "8px 12px", textDecoration: "none", color: "#0f172a", borderRadius: 8 }}
                >
                  تسجيل الدخول
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  style={{ padding: "8px 12px", textDecoration: "none", color: "#0f172a", borderRadius: 8 }}
                >
                  إنشاء حساب
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/login");
                  }}
                  style={{
                    padding: "8px 12px",
                    textAlign: "right",
                    background: "#fee2e2",
                    color: "#991b1b",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  تسجيل الخروج
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1050, margin: "28px auto", padding: "0 16px 48px" }}>
        <section
          style={{
            background: "#f8fafc",
            borderRadius: 18,
            padding: "28px 32px",
            boxShadow: "0 6px 20px rgba(15, 23, 42, 0.06)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
            <Avatar
              name={profileInfo.name}
              avatar={profileInfo.avatar}
              size={84}
              fontSize="2rem"
            />

            {!isEditingProfile ? (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h1 style={{ margin: 0, fontSize: "1.65rem", fontWeight: 800 }}>
                    {profileInfo.name}
                  </h1>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#15803d",
                      padding: "3px 10px",
                      borderRadius: 999,
                      fontSize: "0.82rem",
                      fontWeight: 700,
                    }}
                  >
                    ✔ {isOtherSeller ? "صفحة ناشر في UniTrade" : "حساب طالب"}
                  </span>
                </div>

                <p style={{ margin: "8px 0 4px", color: "#334155", fontWeight: 600 }}>
                  {profileInfo.faculty}
                </p>
                <p style={{ margin: "0 0 14px", color: "#64748b", fontSize: "0.9rem" }}>
                  عضو منذ {profileInfo.memberSince}
                </p>

                {!isOtherSeller && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditForm({
                        name: profileInfo.name,
                        faculty: profileInfo.faculty,
                        avatar: profileInfo.avatar,
                      });
                      setIsEditingProfile(true);
                    }}
                    style={{
                      background: "#c58b18",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 10,
                      padding: "9px 18px",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    تعديل بيانات الحساب
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} style={{ display: "grid", gap: 10, minWidth: 270 }}>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="الاسم الكامل"
                  style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
                />
                <input
                  type="text"
                  value={editForm.faculty}
                  onChange={(e) => setEditForm((p) => ({ ...p, faculty: e.target.value }))}
                  placeholder="الكلية والجامعة"
                  style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
                />
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const img = await compressImage(file, 360, 0.8);
                      setEditForm((p) => ({ ...p, avatar: img }));
                    }
                  }}
                />
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontFamily: "inherit" }}
                  >
                    تغيير الصورة
                  </button>
                  <button
                    type="submit"
                    style={{ padding: "6px 14px", borderRadius: 8, border: "none", background: "#16a34a", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    حفظ
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "#dc2626", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}
          </div>

          <div style={{ textAlign: "right", minWidth: 190 }}>
            <div style={{ color: "#1e293b", fontWeight: 700, lineHeight: 1.9 }}>
              <div>الإعلانات النشطة: {products.length}</div>
              <div>التقييمات: {reviews.length}</div>
              <div>التقييم العام: {avgRating}</div>
            </div>
            {!isOtherSeller && (
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                style={{
                  marginTop: 10,
                  background: "#ffffff",
                  color: "#0f172a",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  padding: "6px 14px",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                إضافة إعلان جديد
              </button>
            )}
          </div>
        </section>

        {isAddOpen && !isOtherSeller && (
          <form
            onSubmit={handleCreateProduct}
            style={{
              background: "#ffffff",
              borderRadius: 14,
              padding: 20,
              marginTop: 16,
              boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
              display: "grid",
              gap: 12,
              maxWidth: 520,
            }}
          >
            <h3 style={{ margin: 0 }}>إضافة إعلان جديد</h3>
            <input
              type="text"
              required
              value={newProduct.title}
              onChange={(e) => setNewProduct((p) => ({ ...p, title: e.target.value }))}
              placeholder="اسم المنتج"
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <input
                type="text"
                value={newProduct.price}
                onChange={(e) => setNewProduct((p) => ({ ...p, price: e.target.value }))}
                placeholder="السعر (مثال: 750 EGP)"
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
              />
              <select
                value={newProduct.category}
                onChange={(e) => setNewProduct((p) => ({ ...p, category: e.target.value }))}
                style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit", background: "#fff" }}
              >
                <option value="books">كتب ومراجع</option>
                <option value="electronics">إلكترونيات</option>
                <option value="tools">أدوات ومستلزمات</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <input
              type="text"
              value={newProduct.description}
              onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
              placeholder="وصف مختصر للمنتج"
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
            />
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <input
                ref={productImgInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const img = await compressImage(file);
                    setNewProduct((p) => ({ ...p, image: img }));
                  }
                }}
              />
              <button
                type="button"
                onClick={() => productImgInputRef.current?.click()}
                style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#f8fafc", cursor: "pointer", fontFamily: "inherit" }}
              >
                {newProduct.image ? "تم اختيار صورة ✓" : "رفع صورة"}
              </button>
              <button
                type="submit"
                style={{ padding: "7px 16px", borderRadius: 8, border: "none", background: "#d97706", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
              >
                نشر الإعلان
              </button>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                style={{ padding: "7px 12px", borderRadius: 8, border: "none", background: "#e2e8f0", cursor: "pointer", fontFamily: "inherit" }}
              >
                إلغاء
              </button>
            </div>
          </form>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 22, flexWrap: "wrap" }}>
          {[
            { key: "reviews", label: `التقييمات الوارده (${reviews.length})` },
            { key: "messages", label: `الرسائل الواردة (${messages.length})` },
            { key: "listings", label: `الإعلانات النشطة (${products.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: "7px 14px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: activeTab === tab.key ? "#ffffff" : "#e2e8f0",
                fontWeight: activeTab === tab.key ? 800 : 600,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 28 }}>
          {activeTab === "listings" &&
            (visibleProducts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px 12px" }}>
                <p style={{ color: "#1e293b", fontWeight: 600, marginBottom: 14 }}>
                  لا توجد إعلانات معروضة حالياً في هذه الصفحة.
                </p>
                {!isOtherSeller && (
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(true)}
                    style={{
                      background: "#ffffff",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "6px 14px",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    + أضف أول إعلان لك
                  </button>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                  gap: 16,
                }}
              >
                {visibleProducts.map((item) => (
                  <div
                    key={item._id}
                    style={{
                      background: "#ffffff",
                      borderRadius: 12,
                      overflow: "hidden",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                      padding: 12,
                    }}
                  >
                    <Link to={`/product/${item._id}`}>
                      <img
                        src={item.image || FALLBACK_PRODUCT_IMAGE}
                        alt={item.title}
                        style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 8 }}
                      />
                    </Link>
                    <h3 style={{ margin: "10px 0 4px" }}>
                      <Link
                        to={`/product/${item._id}`}
                        style={{ color: "#0f172a", textDecoration: "none" }}
                      >
                        {item.title}
                      </Link>
                    </h3>
                    <div style={{ color: "#b45309", fontWeight: 800 }}>{item.price}</div>
                    {item.description && (
                      <p style={{ color: "#64748b", fontSize: "0.88rem", margin: "6px 0" }}>
                        {item.description}
                      </p>
                    )}
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <Link
                        to={`/product/${item._id}`}
                        style={{
                          background: "#f1f5f9",
                          color: "#0f172a",
                          textDecoration: "none",
                          borderRadius: 6,
                          padding: "5px 10px",
                          fontWeight: 700,
                          fontSize: "0.85rem",
                        }}
                      >
                        التفاصيل
                      </Link>
                      {!isOtherSeller && (
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(item._id)}
                          style={{
                            background: "#dc2626",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            padding: "5px 12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            fontFamily: "inherit",
                            fontSize: "0.85rem",
                          }}
                        >
                          حذف
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {activeTab === "messages" && (
            <div
              style={{
                background: "#ffffff",
                borderRadius: 12,
                padding: 18,
                maxWidth: 640,
                margin: "0 auto",
              }}
            >
              {messages.length === 0 ? (
                <p style={{ color: "#64748b", textAlign: "center", margin: 0 }}>
                  لا توجد رسائل واردة حالياً.
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m._id || m.id} style={{ borderBottom: "1px solid #e2e8f0", padding: "12px 0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong>{m.senderName || m.sender}</strong>
                      {m.productTitle && (
                        <span style={{ color: "#b45309", fontSize: "0.82rem", fontWeight: 700 }}>
                          بخصوص: {m.productTitle}
                        </span>
                      )}
                    </div>
                    <p style={{ margin: "6px 0", color: "#1e293b" }}>{m.text}</p>

                    {m.replyText && (
                      <div
                        style={{
                          background: "#f8fafc",
                          borderRight: "3px solid #0f2342",
                          padding: "8px 12px",
                          borderRadius: 6,
                          marginTop: 6,
                          fontSize: "0.9rem",
                        }}
                      >
                        <strong>ردك:</strong> {m.replyText}
                      </div>
                    )}

                    {!isOtherSeller && !m.replyText && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingId(replyingId === m._id ? null : m._id);
                            setReplyText("");
                          }}
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "4px 10px",
                            fontSize: "0.82rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            fontFamily: "inherit",
                            marginTop: 4,
                          }}
                        >
                          رد على الرسالة
                        </button>

                        {replyingId === m._id && (
                          <form
                            onSubmit={(e) => handleReplyIncoming(e, m)}
                            style={{ display: "flex", gap: 8, marginTop: 8 }}
                          >
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="اكتب ردك..."
                              style={{
                                flex: 1,
                                padding: "7px 10px",
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                                fontFamily: "inherit",
                              }}
                            />
                            <button
                              type="submit"
                              style={{
                                background: "#0f2342",
                                color: "#fff",
                                border: "none",
                                borderRadius: 8,
                                padding: "7px 12px",
                                fontWeight: 700,
                                cursor: "pointer",
                                fontFamily: "inherit",
                              }}
                            >
                              إرسال الرد
                            </button>
                          </form>
                        )}
                      </>
                    )}
                  </div>
                ))
              )}

              {isOtherSeller && (
                <form onSubmit={handleSendMessageToOther} style={{ display: "flex", gap: 8, marginTop: 14 }}>
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder={`اكتب رسالة إلى ${profileInfo.name}...`}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      background: "#0f2342",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      padding: "8px 14px",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    إرسال
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div
              style={{
                background: "#ffffff",
                borderRadius: 12,
                padding: 18,
                maxWidth: 640,
                margin: "0 auto",
              }}
            >
              {isOtherSeller && (
                <form
                  onSubmit={handleAddReview}
                  style={{
                    display: "grid",
                    gap: 10,
                    marginBottom: 18,
                    paddingBottom: 14,
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
                    أضف تقييمك وتعليقك لـ {profileInfo.name}
                  </h3>
                  <select
                    value={reviewInput.stars}
                    onChange={(e) => setReviewInput((p) => ({ ...p, stars: e.target.value }))}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                      background: "#fff",
                    }}
                  >
                    <option value="5">★★★★★ (5 نجوم)</option>
                    <option value="4">★★★★☆ (4 نجوم)</option>
                    <option value="3">★★★☆☆ (3 نجوم)</option>
                    <option value="2">★★☆☆☆ (نجمتان)</option>
                    <option value="1">★☆☆☆☆ (نجمة واحدة)</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={reviewInput.comment}
                    onChange={(e) => setReviewInput((p) => ({ ...p, comment: e.target.value }))}
                    placeholder="اكتب تعليقك عن التعامل أو المنتج..."
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      background: "#d97706",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      padding: "8px 14px",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    إرسال التقييم
                  </button>
                </form>
              )}

              {reviews.length === 0 ? (
                <p style={{ color: "#64748b", textAlign: "center", margin: 0 }}>
                  لا توجد تقييمات حتى الآن.
                </p>
              ) : (
                reviews.map((r) => {
                  const count = Math.min(5, Math.max(1, Number(r.stars) || 5));
                  return (
                    <div key={r._id || r.id} style={{ borderBottom: "1px solid #e2e8f0", padding: "10px 0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong>{r.author}</strong>
                        <span style={{ color: "#d97706", fontWeight: 800 }}>
                          {"★".repeat(count)}
                          {"☆".repeat(5 - count)} ({count}/5)
                        </span>
                      </div>
                      <p style={{ margin: "6px 0 0", color: "#334155" }}>{r.comment}</p>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
