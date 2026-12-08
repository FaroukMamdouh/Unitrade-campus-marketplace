import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import "./profile.css";

const API_BASE = "http://localhost:5000/api";

const DEFAULT_PROFILE = {
  fullName: "طالب UniTrade",
  email: "",
  faculty: "لم يتم تحديد الكلية بعد",
  memberSince: "2026",
  rating: "جديد",
  reviewsCount: 0,
  salesCount: 0,
  avatar: ""
};

const FALLBACK_PRODUCT_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80";

function getAuthorKey(userObj) {
  if (!userObj) return "guest";
  const email = (userObj.email || "").trim().toLowerCase();
  if (email) return email;
  const name = (userObj.fullName || "").trim().toLowerCase();
  return name || "guest";
}

function getProductId(item) {
  return item?._id || item?.id;
}

function getReviewId(rev) {
  return rev?._id || rev?.id;
}

function normalizeUser(raw) {
  if (!raw || typeof raw !== "object") return DEFAULT_PROFILE;
  const source =
    raw.user && typeof raw.user === "object" ? raw.user : raw;
  const resolvedName =
    source.fullName ||
    source.name ||
    source.username ||
    (source.email ? source.email.split("@")[0] : DEFAULT_PROFILE.fullName);

  return {
    ...DEFAULT_PROFILE,
    ...source,
    fullName: resolvedName,
    email: source.email || DEFAULT_PROFILE.email,
    faculty: source.faculty || DEFAULT_PROFILE.faculty,
    memberSince: source.memberSince || "2026",
    reviewsCount: Number.isFinite(Number(source.reviewsCount))
      ? Number(source.reviewsCount)
      : 0,
    salesCount: Number.isFinite(Number(source.salesCount))
      ? Number(source.salesCount)
      : 0,
    rating: source.rating || "جديد",
    avatar: typeof source.avatar === "string" ? source.avatar : ""
  };
}

function resolveProductImage(title, customImage) {
  const cleanedCustom = (customImage || "").trim();
  if (cleanedCustom) return cleanedCustom;

  const text = (title || "").toLowerCase();
  if (
    text.includes("كتاب") ||
    text.includes("book") ||
    text.includes("خوارزميات") ||
    text.includes("calculus")
  ) {
    return "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80";
  }
  if (
    text.includes("لاب") ||
    text.includes("لابتوب") ||
    text.includes("laptop") ||
    text.includes("macbook") ||
    text.includes("hp")
  ) {
    return "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&q=80";
  }
  if (
    text.includes("حاسبة") ||
    text.includes("حاسبه") ||
    text.includes("calculator") ||
    text.includes("casio")
  ) {
    return "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=500&q=80";
  }
  if (
    text.includes("مكتب") ||
    text.includes("كرسي") ||
    text.includes("desk")
  ) {
    return "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=500&q=80";
  }

  return FALLBACK_PRODUCT_IMAGE;
}

function compressImageFile(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة الملف"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("الملف ليس صورة صالحة"));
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
        if (!ctx) {
          resolve(typeof reader.result === "string" ? reader.result : "");
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      };
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.readAsDataURL(file);
  });
}

function AvatarBadge({ name, avatar, sizeClass = "ut-avatar-lg" }) {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={sizeClass}
        style={{ objectFit: "cover" }}
      />
    );
  }
  const initial = (name || "U").trim().charAt(0).toUpperCase();
  return (
    <div
      className={`${sizeClass} ut-avatar-fallback`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #2563eb, #1e3a8a)",
        color: "#ffffff",
        fontWeight: 700,
        fontSize: sizeClass === "ut-mini-avatar" ? "0.95rem" : "1.8rem",
        userSelect: "none",
        flexShrink: 0
      }}
    >
      {initial}
    </div>
  );
}

export default function Profile({ isExternalSeller = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { sellerKey } = useParams();
  const dropdownRef = useRef(null);
  const addFileInputRef = useRef(null);
  const editFileInputRef = useRef(null);
  const avatarFileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("listings");
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProcessingAvatar, setIsProcessingAvatar] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [productForm, setProductForm] = useState({
    title: "",
    price: "750 EGP",
    condition: "حالة جيدة",
    description: "",
    imageUrl: "",
    uploadedImage: "",
    uploadedFileName: ""
  });
  const [formError, setFormError] = useState("");
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const [editingProductId, setEditingProductId] = useState(null);
  const [editProductForm, setEditProductForm] = useState({
    title: "",
    price: "",
    condition: "حالة جيدة",
    description: "",
    imageUrl: "",
    uploadedImage: "",
    uploadedFileName: ""
  });
  const [editFormError, setEditFormError] = useState("");
  const [isProcessingEditImage, setIsProcessingEditImage] = useState(false);

  const [loggedInUser, setLoggedInUser] = useState(() => {
    const savedUser = localStorage.getItem("unitrade_user");
    if (!savedUser) return DEFAULT_PROFILE;
    try {
      return normalizeUser(JSON.parse(savedUser));
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const decodedSellerKey = sellerKey
    ? decodeURIComponent(sellerKey).trim().toLowerCase()
    : "";

  const isViewingOtherProfile = Boolean(
    isExternalSeller &&
      decodedSellerKey &&
      decodedSellerKey !== getAuthorKey(loggedInUser)
  );

  const [user, setUser] = useState(() => {
    if (isViewingOtherProfile) {
      const stateSeller = location.state?.sellerProfile || {};
      return {
        ...DEFAULT_PROFILE,
        fullName:
          stateSeller.fullName ||
          (decodedSellerKey.includes("@")
            ? decodedSellerKey.split("@")[0]
            : decodedSellerKey || "بائع UniTrade"),
        email:
          stateSeller.email ||
          (decodedSellerKey.includes("@") ? decodedSellerKey : ""),
        faculty: stateSeller.faculty || "طالب جامعي"
      };
    }
    return loggedInUser;
  });

  useEffect(() => {
    if (isViewingOtherProfile) {
      const stateSeller = location.state?.sellerProfile || {};
      setUser({
        ...DEFAULT_PROFILE,
        fullName:
          stateSeller.fullName ||
          (decodedSellerKey.includes("@")
            ? decodedSellerKey.split("@")[0]
            : decodedSellerKey || "بائع UniTrade"),
        email:
          stateSeller.email ||
          (decodedSellerKey.includes("@") ? decodedSellerKey : ""),
        faculty: stateSeller.faculty || "طالب جامعي"
      });
    } else {
      setUser(loggedInUser);
    }
  }, [isViewingOtherProfile, decodedSellerKey, location.state, loggedInUser]);

  const [editForm, setEditForm] = useState({
    fullName: user.fullName,
    faculty: user.faculty,
    avatar: user.avatar || ""
  });

  useEffect(() => {
    setEditForm({
      fullName: user.fullName,
      faculty: user.faculty,
      avatar: user.avatar || ""
    });
  }, [user.fullName, user.faculty, user.avatar]);

  const ownerKey = isViewingOtherProfile
    ? decodedSellerKey
    : (loggedInUser.email || "guest").trim().toLowerCase();

  const storageProductsKey = `unitrade_products_${ownerKey}`;
  const storageMessagesKey = `unitrade_messages_${ownerKey}`;
  const storageReviewsKey = `unitrade_reviews_${ownerKey}`;

  const [products, setProducts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [externalMessageText, setExternalMessageText] = useState("");
  const [reviewForm, setReviewForm] = useState({
    stars: "5",
    comment: ""
  });

  const applyReviewsStats = (nextReviews, targetUserObj, shouldPersistOwn) => {
    const nextRating =
      nextReviews.length === 0
        ? "جديد"
        : `${(
            nextReviews.reduce((acc, r) => acc + Number(r.stars || 5), 0) /
            nextReviews.length
          ).toFixed(1)} ★`;

    setUser((prev) => ({
      ...prev,
      ...(targetUserObj || {}),
      reviewsCount: nextReviews.length,
      rating: nextRating
    }));

    if (shouldPersistOwn && !isViewingOtherProfile) {
      setLoggedInUser((prev) => {
        const updated = {
          ...prev,
          reviewsCount: nextReviews.length,
          rating: nextRating
        };
        try {
          localStorage.setItem("unitrade_user", JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }
  };

  useEffect(() => {
    let active = true;
    const savedProducts = localStorage.getItem(storageProductsKey);
    let localList = [];
    if (savedProducts) {
      try {
        const parsed = JSON.parse(savedProducts);
        if (Array.isArray(parsed)) localList = parsed;
      } catch {
        localList = [];
      }
    }
    setProducts(localList);

    fetch(`${API_BASE}/products?ownerEmail=${encodeURIComponent(ownerKey)}`)
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error("API error"))
      )
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        if (data.length > 0) {
          setProducts(data);
        }
      })
      .catch(() => {});

    const savedMsgs = localStorage.getItem(storageMessagesKey);
    if (savedMsgs) {
      try {
        const parsed = JSON.parse(savedMsgs);
        setMessages(Array.isArray(parsed) ? parsed : []);
      } catch {
        setMessages([]);
      }
    } else if (!isViewingOtherProfile) {
      setMessages([
        {
          id: 1,
          sender: "إدارة UniTrade",
          text: "أهلاً بك في UniTrade. هنا تظهر الرسائل الواردة إليك من الطلاب.",
          time: "اليوم"
        }
      ]);
    } else {
      setMessages([]);
    }

    let localReviews = [];
    const savedReviews = localStorage.getItem(storageReviewsKey);
    if (savedReviews) {
      try {
        const parsed = JSON.parse(savedReviews);
        if (Array.isArray(parsed)) localReviews = parsed;
      } catch {
        localReviews = [];
      }
    }
    setReviews(localReviews);
    applyReviewsStats(localReviews, null, false);

    fetch(`${API_BASE}/reviews?targetKey=${encodeURIComponent(ownerKey)}`)
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error("API error"))
      )
      .then((dbReviews) => {
        if (!active || !Array.isArray(dbReviews)) return;
        setReviews(dbReviews);
        try {
          localStorage.setItem(storageReviewsKey, JSON.stringify(dbReviews));
        } catch {}
        applyReviewsStats(dbReviews, null, !isViewingOtherProfile);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [
    ownerKey,
    storageProductsKey,
    storageMessagesKey,
    storageReviewsKey,
    isViewingOtherProfile
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(storageProductsKey, JSON.stringify(products));
    } catch {}
  }, [products, storageProductsKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageMessagesKey, JSON.stringify(messages));
    } catch {}
  }, [messages, storageMessagesKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageReviewsKey, JSON.stringify(reviews));
    } catch {}
  }, [reviews, storageReviewsKey]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("unitrade_user");
    setIsMenuOpen(false);
    navigate("/login");
  };

  const handleAvatarFileChange = async (e) => {
    if (isViewingOtherProfile) return;
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setIsProcessingAvatar(true);
    try {
      const compressed = await compressImageFile(file, 400, 0.8);
      if (compressed) {
        setEditForm((prev) => ({ ...prev, avatar: compressed }));
      }
    } finally {
      setIsProcessingAvatar(false);
      e.target.value = "";
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (isViewingOtherProfile) return;
    if (!editForm.fullName.trim() || !editForm.faculty.trim()) return;

    const updatedUser = {
      ...loggedInUser,
      fullName: editForm.fullName.trim(),
      faculty: editForm.faculty.trim(),
      avatar: editForm.avatar || ""
    };

    try {
      if (updatedUser.email) {
        const res = await fetch(`${API_BASE}/auth/profile`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: updatedUser.email,
            name: updatedUser.fullName,
            faculty: updatedUser.faculty,
            avatar: updatedUser.avatar
          })
        });
        if (res.ok) {
          const data = await res.json();
          const serverUser = normalizeUser(data.user || data);
          const merged = {
            ...updatedUser,
            ...serverUser,
            fullName: serverUser.fullName || updatedUser.fullName,
            faculty: serverUser.faculty || updatedUser.faculty,
            avatar: serverUser.avatar ?? updatedUser.avatar
          };
          setLoggedInUser(merged);
          setUser(merged);
          localStorage.setItem("unitrade_user", JSON.stringify(merged));
          setIsEditingProfile(false);
          return;
        }
      }
    } catch {}

    setLoggedInUser(updatedUser);
    setUser(updatedUser);
    localStorage.setItem("unitrade_user", JSON.stringify(updatedUser));
    setIsEditingProfile(false);
  };

  const openAddProductModal = () => {
    if (isViewingOtherProfile) return;
    setFormError("");
    setProductForm({
      title: "",
      price: "750 EGP",
      condition: "حالة جيدة",
      description: "",
      imageUrl: "",
      uploadedImage: "",
      uploadedFileName: ""
    });
    setIsAddModalOpen(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setIsProcessingImage(true);
    setFormError("");
    try {
      const compressed = await compressImageFile(file);
      if (compressed) {
        setProductForm((prev) => ({
          ...prev,
          uploadedImage: compressed,
          uploadedFileName: file.name,
          imageUrl: ""
        }));
      }
    } catch {
      setFormError("تعذر معالجة الصورة المختارة، جرب صورة أخرى أو ضع رابط صورة.");
    } finally {
      setIsProcessingImage(false);
      e.target.value = "";
    }
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    if (isViewingOtherProfile) return;
    if (!productForm.title.trim()) {
      setFormError("من فضلك أدخل اسم المنتج.");
      return;
    }

    const finalImage = resolveProductImage(
      productForm.title,
      productForm.uploadedImage || productForm.imageUrl
    );

    const payload = {
      title: productForm.title.trim(),
      price: (productForm.price || "750 EGP").trim(),
      condition: (productForm.condition || "حالة جيدة").trim(),
      description: (productForm.description || "").trim(),
      ownerEmail: ownerKey,
      ownerName: loggedInUser.fullName || "طالب UniTrade",
      image: finalImage
    };

    try {
      const res = await fetch(`${API_BASE}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const saved = await res.json();
        setProducts((prev) => [saved, ...prev]);
        setActiveTab("listings");
        setIsAddModalOpen(false);
        return;
      }
    } catch {}

    const localProduct = {
      id: Date.now(),
      ...payload
    };
    setProducts((prev) => [localProduct, ...prev]);
    setActiveTab("listings");
    setIsAddModalOpen(false);
  };

  const openEditProductModal = (targetId) => {
    if (isViewingOtherProfile) return;
    const target = products.find(
      (p) => String(getProductId(p)) === String(targetId)
    );
    if (!target) return;
    setEditFormError("");
    const isDataUrl =
      typeof target.image === "string" && target.image.startsWith("data:");
    setEditingProductId(targetId);
    setEditProductForm({
      title: target.title,
      price: target.price,
      condition: target.condition || "حالة جيدة",
      description: target.description || "",
      imageUrl: isDataUrl ? "" : target.image || "",
      uploadedImage: isDataUrl ? target.image : "",
      uploadedFileName: isDataUrl ? "الصورة الحالية" : ""
    });
  };

  const handleEditFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setIsProcessingEditImage(true);
    setEditFormError("");
    try {
      const compressed = await compressImageFile(file);
      if (compressed) {
        setEditProductForm((prev) => ({
          ...prev,
          uploadedImage: compressed,
          uploadedFileName: file.name,
          imageUrl: ""
        }));
      }
    } catch {
      setEditFormError("تعذر معالجة الصورة المختارة، جرب صورة أخرى.");
    } finally {
      setIsProcessingEditImage(false);
      e.target.value = "";
    }
  };

  const handleSaveEditedProduct = async (e) => {
    e.preventDefault();
    if (isViewingOtherProfile) return;
    if (!editProductForm.title.trim()) {
      setEditFormError("من فضلك أدخل اسم المنتج.");
      return;
    }

    const updatedImage = resolveProductImage(
      editProductForm.title,
      editProductForm.uploadedImage || editProductForm.imageUrl
    );

    const updatedFields = {
      title: editProductForm.title.trim(),
      price: (editProductForm.price || "750 EGP").trim(),
      condition: (editProductForm.condition || "حالة جيدة").trim(),
      description: (editProductForm.description || "").trim(),
      image: updatedImage
    };

    try {
      const res = await fetch(`${API_BASE}/products/${editingProductId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedFields)
      });
      if (res.ok) {
        const saved = await res.json();
        setProducts((prev) =>
          prev.map((item) =>
            String(getProductId(item)) === String(editingProductId)
              ? saved
              : item
          )
        );
        setEditingProductId(null);
        return;
      }
    } catch {}

    setProducts((prev) =>
      prev.map((item) =>
        String(getProductId(item)) === String(editingProductId)
          ? { ...item, ...updatedFields }
          : item
      )
    );
    setEditingProductId(null);
  };

  const handleDeleteProduct = async (targetId) => {
    if (isViewingOtherProfile) return;
    try {
      await fetch(`${API_BASE}/products/${targetId}`, { method: "DELETE" });
    } catch {}
    setProducts((prev) =>
      prev.filter((item) => String(getProductId(item)) !== String(targetId))
    );
  };

  const handleSendMessageToSeller = (e) => {
    e.preventDefault();
    if (!isViewingOtherProfile || !externalMessageText.trim()) return;
    const msg = {
      id: Date.now(),
      sender: loggedInUser.fullName || "طالب UniTrade",
      senderKey: getAuthorKey(loggedInUser),
      text: externalMessageText.trim(),
      time: "الآن"
    };
    setMessages((prev) => [...prev, msg]);
    setExternalMessageText("");
  };

  const handleReplyToIncomingMessage = (e, targetMsg) => {
    e.preventDefault();
    if (isViewingOtherProfile || !replyText.trim() || !targetMsg) return;
    const replyEntry = {
      id: Date.now(),
      sender: `ردك على ${targetMsg.sender}`,
      text: replyText.trim(),
      time: "الآن"
    };
    setMessages((prev) => [...prev, replyEntry]);
    setReplyText("");
    setReplyingToId(null);
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!isViewingOtherProfile || !reviewForm.comment.trim()) return;

    const numericStars = Math.min(
      5,
      Math.max(1, Number(reviewForm.stars) || 5)
    );

    const payload = {
      targetKey: ownerKey,
      author: loggedInUser.fullName || "طالب UniTrade",
      authorKey: getAuthorKey(loggedInUser),
      stars: numericStars,
      comment: reviewForm.comment.trim(),
      dateLabel: "اليوم"
    };

    let createdReview = {
      id: Date.now(),
      ...payload,
      date: "اليوم"
    };

    try {
      const res = await fetch(`${API_BASE}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const saved = await res.json();
        createdReview = { ...saved, date: saved.dateLabel || "اليوم" };
      }
    } catch {}

    const nextReviews = [createdReview, ...reviews];
    setReviews(nextReviews);
    applyReviewsStats(nextReviews, null, false);
    setReviewForm({ stars: "5", comment: "" });
  };

  const handleDeleteReview = async (reviewId) => {
    const currentKey = getAuthorKey(loggedInUser);
    const target = reviews.find(
      (r) => String(getReviewId(r)) === String(reviewId)
    );
    if (!target || (target.authorKey && target.authorKey !== currentKey)) {
      return;
    }
    try {
      await fetch(
        `${API_BASE}/reviews/${reviewId}?authorKey=${encodeURIComponent(currentKey)}`,
        { method: "DELETE" }
      );
    } catch {}
    const nextReviews = reviews.filter(
      (r) => String(getReviewId(r)) !== String(reviewId)
    );
    setReviews(nextReviews);
    applyReviewsStats(nextReviews, null, false);
  };

  const currentUserKey = getAuthorKey(loggedInUser);

  const filteredProducts = products.filter((item) =>
    (item.title || "")
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
  );

  const previewImage = resolveProductImage(
    productForm.title,
    productForm.uploadedImage || productForm.imageUrl
  );

  const editPreviewImage = resolveProductImage(
    editProductForm.title,
    editProductForm.uploadedImage || editProductForm.imageUrl
  );

  return (
    <div className="dashboard-wrapper" dir="rtl">
      <header className="ut-navbar">
        <div className="ut-nav-right">
          <Link to="/" className="ut-brand">
            <span className="ut-brand-icon"></span>
            <span>UniTrade</span>
          </Link>
          <nav className="ut-nav-links">
            <Link to="/">الرئيسية</Link>
            <Link to="/profile">ملفي الشخصي</Link>
            {!isViewingOtherProfile && (
              <a
                href="#messages"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveTab("messages");
                }}
              >
                الرسائل الواردة ({messages.length})
              </a>
            )}
          </nav>
        </div>

        <div className="ut-nav-left">
          <div className="ut-search-box">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن كتب، أدوات..."
            />
            <span className="ut-search-icon"></span>
          </div>

          {!isViewingOtherProfile && (
            <button
              type="button"
              className="ut-icon-btn"
              onClick={() => setActiveTab("messages")}
              title="الرسائل الواردة"
            >
              ✉
            </button>
          )}

          <div className="ut-profile-dropdown-wrap" ref={dropdownRef}>
            <div className="ut-profile-trigger">
              <Link
                to="/profile"
                className="ut-mini-avatar"
                title="الملف الشخصي"
              >
                <AvatarBadge
                  name={loggedInUser.fullName}
                  avatar={loggedInUser.avatar}
                  sizeClass="ut-mini-avatar"
                />
              </Link>
              <button
                type="button"
                className={`ut-arrow-login-btn ${isMenuOpen ? "open" : ""}`}
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-expanded={isMenuOpen}
                aria-label="قائمة الحساب"
              >
                ▾
              </button>
            </div>

            {isMenuOpen && (
              <div className="ut-dropdown-menu">
                <div className="ut-dropdown-header">
                  <strong>{loggedInUser.fullName}</strong>
                  {loggedInUser.email && <span>{loggedInUser.email}</span>}
                </div>
                <Link
                  to="/profile"
                  className="ut-dropdown-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  الملف الشخصي
                </Link>
                <Link
                  to="/login"
                  className="ut-dropdown-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  تسجيل الدخول (Login)
                </Link>
                <Link
                  to="/register"
                  className="ut-dropdown-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  إنشاء حساب جديد
                </Link>
                <hr className="ut-dropdown-divider" />
                <button
                  type="button"
                  className="ut-dropdown-item ut-dropdown-logout"
                  onClick={handleLogout}
                >
                  تسجيل الخروج
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="ut-main-bg">
        <div className="ut-container">
          <section className="ut-profile-banner">
            <div className="ut-profile-info">
              <AvatarBadge
                name={user.fullName}
                avatar={user.avatar}
                sizeClass="ut-avatar-lg"
              />

              <div className="ut-user-details">
                {!isViewingOtherProfile && !isEditingProfile ? (
                  <>
                    <div className="ut-name-row">
                      <h2>{user.fullName}</h2>
                      <span className="ut-badge-verified">حساب طالب</span>
                    </div>
                    <p className="ut-faculty">{user.faculty}</p>
                    <p className="ut-since">عضو منذ {user.memberSince}</p>
                    {reviews.length > 0 && (
                      <div className="ut-rating-row">
                        <span className="ut-rating-num">{user.rating}</span>
                        <span className="ut-reviews-count">
                          ({reviews.length} تقييم وارد)
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      className="ut-edit-profile-btn"
                      onClick={() => {
                        setEditForm({
                          fullName: user.fullName,
                          faculty: user.faculty,
                          avatar: user.avatar
                        });
                        setIsEditingProfile(true);
                      }}
                    >
                      تعديل بيانات الحساب
                    </button>
                  </>
                ) : !isViewingOtherProfile && isEditingProfile ? (
                  <form
                    className="ut-inline-edit-form"
                    onSubmit={handleSaveProfile}
                  >
                    <input
                      type="text"
                      value={editForm.fullName}
                      onChange={(e) =>
                        setEditForm({ ...editForm, fullName: e.target.value })
                      }
                      placeholder="الاسم الكامل"
                    />
                    <input
                      type="text"
                      value={editForm.faculty}
                      onChange={(e) =>
                        setEditForm({ ...editForm, faculty: e.target.value })
                      }
                      placeholder="الكلية والجامعة"
                    />
                    <input
                      ref={avatarFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      style={{ display: "none" }}
                    />
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="ut-btn-edit"
                        disabled={isProcessingAvatar}
                        onClick={() =>
                          avatarFileInputRef.current &&
                          avatarFileInputRef.current.click()
                        }
                      >
                        {isProcessingAvatar
                          ? "جاري رفع الصورة..."
                          : "تغيير صورة البروفايل"}
                      </button>
                      {editForm.avatar && (
                        <button
                          type="button"
                          className="ut-btn-delete"
                          onClick={() =>
                            setEditForm((prev) => ({ ...prev, avatar: "" }))
                          }
                        >
                          إزالة الصورة
                        </button>
                      )}
                    </div>
                    <div className="ut-inline-edit-actions">
                      <button type="submit" className="ut-btn-edit">
                        حفظ
                      </button>
                      <button
                        type="button"
                        className="ut-btn-delete"
                        onClick={() => setIsEditingProfile(false)}
                      >
                        إلغاء
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="ut-name-row">
                      <h2>{user.fullName}</h2>
                      <span className="ut-badge-verified">بائع في UniTrade</span>
                    </div>
                    <p className="ut-faculty">{user.faculty}</p>
                    {user.email && <p className="ut-since">{user.email}</p>}
                    {reviews.length > 0 && (
                      <div className="ut-rating-row">
                        <span className="ut-rating-num">{user.rating}</span>
                        <span className="ut-reviews-count">
                          ({reviews.length})
                        </span>
                      </div>
                    )}
                    <div style={{ marginTop: "8px" }}>
                      <Link
                        to="/"
                        className="ut-btn-edit"
                        style={{ textDecoration: "none" }}
                      >
                        العودة للسوق
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="ut-profile-stats">
              <div className="ut-stats-pills">
                <div className="ut-stat-pill">
                  الإعلانات النشطة: {products.length}
                </div>
                <div className="ut-stat-pill">
                  التقييمات: {reviews.length}
                </div>
                <div className="ut-stat-pill">
                  التقييم العام: {user.rating}
                </div>
              </div>

              {!isViewingOtherProfile && (
                <button
                  type="button"
                  className="ut-add-btn"
                  onClick={openAddProductModal}
                >
                  إضافة إعلان جديد
                </button>
              )}
            </div>
          </section>

          <section className="ut-content-card" id="listings">
            <div className="ut-tabs-bar">
              <button
                type="button"
                className={`ut-tab ${activeTab === "reviews" ? "active" : ""}`}
                onClick={() => setActiveTab("reviews")}
              >
                {isViewingOtherProfile
                  ? `تقييمات ${user.fullName} (${reviews.length})`
                  : `التقييمات الواردة (${reviews.length})`}
              </button>

              {!isViewingOtherProfile && (
                <button
                  type="button"
                  className={`ut-tab ${activeTab === "messages" ? "active" : ""}`}
                  onClick={() => setActiveTab("messages")}
                >
                  الرسائل الواردة ({messages.length})
                </button>
              )}

              {isViewingOtherProfile && (
                <button
                  type="button"
                  className={`ut-tab ${activeTab === "contact" ? "active" : ""}`}
                  onClick={() => setActiveTab("contact")}
                >
                  إرسال رسالة لـ {user.fullName}
                </button>
              )}

              <button
                type="button"
                className={`ut-tab ${activeTab === "listings" ? "active" : ""}`}
                onClick={() => setActiveTab("listings")}
              >
                الإعلانات النشطة ({filteredProducts.length})
              </button>
            </div>

            {activeTab === "listings" &&
              (filteredProducts.length > 0 ? (
                <div className="ut-products-grid">
                  {filteredProducts.map((item) => {
                    const itemId = getProductId(item);
                    return (
                      <article key={itemId} className="ut-product-card">
                        <div className="ut-product-img-wrap">
                          <img
                            src={item.image || FALLBACK_PRODUCT_IMAGE}
                            alt={item.title}
                            onError={(e) => {
                              if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                                e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                              }
                            }}
                          />
                        </div>
                        <h3 className="ut-product-title">{item.title}</h3>
                        <p className="ut-product-price">{item.price}</p>
                        <p className="ut-product-condition">{item.condition}</p>
                        {item.description && (
                          <p
                            style={{
                              margin: "6px 0 0",
                              color: "#475569",
                              fontSize: "0.86rem",
                              lineHeight: 1.45
                            }}
                          >
                            {item.description}
                          </p>
                        )}
                        {!isViewingOtherProfile && (
                          <div className="ut-product-actions">
                            <button
                              type="button"
                              className="ut-btn-edit"
                              onClick={() => openEditProductModal(itemId)}
                            >
                              تعديل
                            </button>
                            <button
                              type="button"
                              className="ut-btn-delete"
                              onClick={() => handleDeleteProduct(itemId)}
                            >
                              حذف
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="ut-empty-state"
                  style={{
                    textAlign: "center",
                    padding: "40px 20px",
                    color: "#475569"
                  }}
                >
                  <p style={{ fontSize: "1.05rem", marginBottom: "12px" }}>
                    {isViewingOtherProfile
                      ? "لا توجد إعلانات معروضة لهذا المستخدم حالياً."
                      : "لا توجد إعلانات معروضة حالياً في ملفك الشخصي."}
                  </p>
                  {!isViewingOtherProfile && (
                    <button
                      type="button"
                      className="ut-add-btn"
                      onClick={openAddProductModal}
                    >
                      + أضف أول إعلان لك
                    </button>
                  )}
                </div>
              ))}

            {!isViewingOtherProfile && activeTab === "messages" && (
              <div id="messages" style={{ padding: "12px 4px" }}>
                {messages.length > 0 ? (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          backgroundColor: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "12px 14px"
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "0.85rem",
                            color: "#64748b",
                            marginBottom: "4px"
                          }}
                        >
                          <strong style={{ color: "#0f172a" }}>
                            {m.sender}
                          </strong>
                          <span>{m.time}</span>
                        </div>
                        <p
                          style={{
                            margin: "0 0 8px",
                            color: "#334155",
                            fontSize: "0.95rem"
                          }}
                        >
                          {m.text}
                        </p>
                        {!String(m.sender || "").startsWith("ردك على ") && (
                          <div>
                            {replyingToId === m.id ? (
                              <form
                                onSubmit={(e) =>
                                  handleReplyToIncomingMessage(e, m)
                                }
                                style={{
                                  display: "flex",
                                  gap: "8px",
                                  marginTop: "6px"
                                }}
                              >
                                <input
                                  type="text"
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder={`اكتب ردك على ${m.sender}...`}
                                  style={{
                                    flex: 1,
                                    padding: "8px 10px",
                                    borderRadius: "8px",
                                    border: "1px solid #cbd5e1",
                                    background: "#fff"
                                  }}
                                />
                                <button type="submit" className="ut-add-btn">
                                  إرسال الرد
                                </button>
                                <button
                                  type="button"
                                  className="ut-btn-delete"
                                  onClick={() => {
                                    setReplyingToId(null);
                                    setReplyText("");
                                  }}
                                >
                                  إلغاء
                                </button>
                              </form>
                            ) : (
                              <button
                                type="button"
                                className="ut-btn-edit"
                                style={{
                                  fontSize: "0.82rem",
                                  padding: "4px 10px"
                                }}
                                onClick={() => {
                                  setReplyingToId(m.id);
                                  setReplyText("");
                                }}
                              >
                                رد على الرسالة
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "24px 12px",
                      color: "#64748b"
                    }}
                  >
                    لا توجد رسائل واردة إليك حتى الآن.
                  </div>
                )}
              </div>
            )}

            {isViewingOtherProfile && activeTab === "contact" && (
              <div style={{ padding: "12px 4px" }}>
                <form
                  onSubmit={handleSendMessageToSeller}
                  style={{
                    display: "grid",
                    gap: "10px",
                    backgroundColor: "#f8fafc",
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0"
                  }}
                >
                  <label style={{ fontWeight: 700, color: "#0f172a" }}>
                    إرسال رسالة إلى {user.fullName}
                  </label>
                  <input
                    type="text"
                    value={externalMessageText}
                    onChange={(e) => setExternalMessageText(e.target.value)}
                    placeholder={`اكتب رسالتك لـ ${user.fullName}...`}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#fff"
                    }}
                  />
                  <div>
                    <button type="submit" className="ut-add-btn">
                      إرسال الرسالة
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === "reviews" && (
              <div style={{ padding: "12px 4px" }}>
                {isViewingOtherProfile && (
                  <form
                    onSubmit={handleAddReview}
                    style={{
                      display: "grid",
                      gap: "10px",
                      marginBottom: "18px",
                      backgroundColor: "#f8fafc",
                      padding: "14px",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0"
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        alignItems: "center",
                        flexWrap: "wrap"
                      }}
                    >
                      <label style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        تقييمك لـ {user.fullName}:
                      </label>
                      <select
                        value={reviewForm.stars}
                        onChange={(e) =>
                          setReviewForm({
                            ...reviewForm,
                            stars: e.target.value
                          })
                        }
                        style={{
                          padding: "6px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          backgroundColor: "#ffffff"
                        }}
                      >
                        <option value="5">5 نجوم (ممتاز)</option>
                        <option value="4">4 نجوم (جيد جداً)</option>
                        <option value="3">3 نجوم (جيد)</option>
                        <option value="2">2 نجمة (مقبول)</option>
                        <option value="1">1 نجمة (ضعيف)</option>
                      </select>
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <input
                        type="text"
                        value={reviewForm.comment}
                        onChange={(e) =>
                          setReviewForm({
                            ...reviewForm,
                            comment: e.target.value
                          })
                        }
                        placeholder="اكتب رأيك أو تعليقك على التعامل..."
                        style={{
                          flex: 1,
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1"
                        }}
                      />
                      <button type="submit" className="ut-add-btn">
                        إضافة تقييم
                      </button>
                    </div>
                  </form>
                )}

                {reviews.length > 0 ? (
                  <div style={{ display: "grid", gap: "10px" }}>
                    {reviews.map((r) => {
                      const revId = getReviewId(r);
                      const canDelete = Boolean(
                        isViewingOtherProfile &&
                          r.authorKey &&
                          r.authorKey === currentUserKey
                      );
                      return (
                        <div
                          key={revId}
                          style={{
                            backgroundColor: "#ffffff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "12px 14px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "12px"
                          }}
                        >
                          <div>
                            <div
                              style={{
                                display: "flex",
                                gap: "10px",
                                marginBottom: "4px",
                                fontSize: "0.85rem",
                                color: "#64748b"
                              }}
                            >
                              <strong style={{ color: "#0f172a" }}>
                                {r.author} • {"★".repeat(r.stars)}
                              </strong>
                              <span>{r.dateLabel || r.date || "اليوم"}</span>
                            </div>
                            <p
                              style={{
                                margin: 0,
                                color: "#334155",
                                fontSize: "0.95rem"
                              }}
                            >
                              {r.comment}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              className="ut-btn-delete"
                              onClick={() => handleDeleteReview(revId)}
                            >
                              حذف
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "24px 12px",
                      color: "#64748b"
                    }}
                  >
                    {isViewingOtherProfile
                      ? "لا توجد تقييمات لهذا البائع حتى الآن."
                      : "لا توجد تقييمات واردة إلى حسابك حتى الآن."}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      {!isViewingOtherProfile && isAddModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 999
          }}
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "480px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "18px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px"
              }}
            >
              <h3 style={{ margin: 0, color: "#0f172a", fontSize: "1.15rem" }}>
                إضافة إعلان جديد
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  color: "#64748b"
                }}
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmitProduct}
              style={{ display: "grid", gap: "14px" }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  اسم المنتج
                </label>
                <input
                  type="text"
                  value={productForm.title}
                  onChange={(e) =>
                    setProductForm({ ...productForm, title: e.target.value })
                  }
                  placeholder="مثال: كتاب خوارزميات أو لابتوب"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px"
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "6px",
                      fontWeight: 600
                    }}
                  >
                    السعر
                  </label>
                  <input
                    type="text"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: e.target.value })
                    }
                    placeholder="750 EGP"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      boxSizing: "border-box"
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "6px",
                      fontWeight: 600
                    }}
                  >
                    حالة المنتج
                  </label>
                  <select
                    value={productForm.condition}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        condition: e.target.value
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="جديدة">جديدة</option>
                    <option value="حالة ممتازة">حالة ممتازة</option>
                    <option value="حالة جيدة">حالة جيدة</option>
                    <option value="مستعمل">مستعمل</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  نبذة عن المنتج
                </label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value
                    })
                  }
                  placeholder="اكتب تفاصيل إضافية مثل الطبعة، الملحقات، أو مكان التسليم في الجامعة..."
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                    resize: "vertical",
                    fontFamily: "inherit"
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  صورة المنتج من جهازك
                </label>
                <input
                  ref={addFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    flexWrap: "wrap"
                  }}
                >
                  <button
                    type="button"
                    className="ut-btn-edit"
                    disabled={isProcessingImage}
                    onClick={() =>
                      addFileInputRef.current &&
                      addFileInputRef.current.click()
                    }
                  >
                    {isProcessingImage
                      ? "جاري تجهيز الصورة..."
                      : "اختر صورة من الجهاز"}
                  </button>
                  {(productForm.uploadedImage || productForm.imageUrl) && (
                    <button
                      type="button"
                      className="ut-btn-delete"
                      onClick={() =>
                        setProductForm((prev) => ({
                          ...prev,
                          uploadedImage: "",
                          uploadedFileName: "",
                          imageUrl: ""
                        }))
                      }
                    >
                      إزالة الصورة المختارة
                    </button>
                  )}
                </div>
                {productForm.uploadedFileName && (
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "0.85rem",
                      color: "#15803d"
                    }}
                  >
                    تم اختيار: {productForm.uploadedFileName}
                  </p>
                )}
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  أو رابط صورة (اختياري)
                </label>
                <input
                  type="text"
                  value={productForm.imageUrl}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      imageUrl: e.target.value,
                      uploadedImage: "",
                      uploadedFileName: ""
                    }))
                  }
                  placeholder="اتركه فارغاً لاختيار صورة تلقائية"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div
                style={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: "10px",
                  padding: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  backgroundColor: "#f8fafc"
                }}
              >
                <img
                  src={previewImage}
                  alt="معاينة المنتج"
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                    }
                  }}
                  style={{
                    width: "68px",
                    height: "68px",
                    objectFit: "cover",
                    borderRadius: "8px",
                    flexShrink: 0
                  }}
                />
                <div style={{ fontSize: "0.9rem", color: "#334155" }}>
                  <div style={{ fontWeight: 700 }}>
                    {productForm.title.trim() || "اسم المنتج سيظهر هنا"}
                  </div>
                  <div style={{ color: "#2563eb", fontWeight: 600 }}>
                    {productForm.price || "750 EGP"} — {productForm.condition}
                  </div>
                </div>
              </div>

              {formError && (
                <p
                  style={{ color: "#dc2626", margin: 0, fontSize: "0.9rem" }}
                >
                  {formError}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "6px"
                }}
              >
                <button
                  type="button"
                  className="ut-btn-delete"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="ut-add-btn"
                  disabled={isProcessingImage}
                >
                  نشر الإعلان
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!isViewingOtherProfile && editingProductId !== null && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 999
          }}
          onClick={() => setEditingProductId(null)}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "480px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "18px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px"
              }}
            >
              <h3 style={{ margin: 0, color: "#0f172a", fontSize: "1.15rem" }}>
                تعديل بيانات الإعلان
              </h3>
              <button
                type="button"
                onClick={() => setEditingProductId(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  color: "#64748b"
                }}
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSaveEditedProduct}
              style={{ display: "grid", gap: "14px" }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  اسم المنتج
                </label>
                <input
                  type="text"
                  value={editProductForm.title}
                  onChange={(e) =>
                    setEditProductForm({
                      ...editProductForm,
                      title: e.target.value
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px"
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "6px",
                      fontWeight: 600
                    }}
                  >
                    السعر
                  </label>
                  <input
                    type="text"
                    value={editProductForm.price}
                    onChange={(e) =>
                      setEditProductForm({
                        ...editProductForm,
                        price: e.target.value
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      boxSizing: "border-box"
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "6px",
                      fontWeight: 600
                    }}
                  >
                    حالة المنتج
                  </label>
                  <select
                    value={editProductForm.condition}
                    onChange={(e) =>
                      setEditProductForm({
                        ...editProductForm,
                        condition: e.target.value
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#ffffff",
                      boxSizing: "border-box"
                    }}
                  >
                    <option value="جديدة">جديدة</option>
                    <option value="حالة ممتازة">حالة ممتازة</option>
                    <option value="حالة جيدة">حالة جيدة</option>
                    <option value="مستعمل">مستعمل</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  نبذة عن المنتج
                </label>
                <textarea
                  rows={3}
                  value={editProductForm.description}
                  onChange={(e) =>
                    setEditProductForm({
                      ...editProductForm,
                      description: e.target.value
                    })
                  }
                  placeholder="اكتب نبذة عن المنتج..."
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box",
                    resize: "vertical",
                    fontFamily: "inherit"
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  تغيير الصورة من الجهاز
                </label>
                <input
                  ref={editFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleEditFileChange}
                  style={{ display: "none" }}
                />
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    flexWrap: "wrap"
                  }}
                >
                  <button
                    type="button"
                    className="ut-btn-edit"
                    disabled={isProcessingEditImage}
                    onClick={() =>
                      editFileInputRef.current &&
                      editFileInputRef.current.click()
                    }
                  >
                    {isProcessingEditImage
                      ? "جاري تجهيز الصورة..."
                      : "اختر صورة جديدة"}
                  </button>
                  {(editProductForm.uploadedImage || editProductForm.imageUrl) && (
                    <button
                      type="button"
                      className="ut-btn-delete"
                      onClick={() =>
                        setEditProductForm((prev) => ({
                          ...prev,
                          uploadedImage: "",
                          uploadedFileName: "",
                          imageUrl: ""
                        }))
                      }
                    >
                      إزالة الصورة
                    </button>
                  )}
                </div>
                {editProductForm.uploadedFileName && (
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "0.85rem",
                      color: "#15803d"
                    }}
                  >
                    الصورة: {editProductForm.uploadedFileName}
                  </p>
                )}
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "6px",
                    fontWeight: 600
                  }}
                >
                  أو رابط صورة (اختياري)
                </label>
                <input
                  type="text"
                  value={editProductForm.imageUrl}
                  onChange={(e) =>
                    setEditProductForm((prev) => ({
                      ...prev,
                      imageUrl: e.target.value,
                      uploadedImage: "",
                      uploadedFileName: ""
                    }))
                  }
                  placeholder="اتركه فارغاً لاختيار صورة تلقائية"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div
                style={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: "10px",
                  padding: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  backgroundColor: "#f8fafc"
                }}
              >
                <img
                  src={editPreviewImage}
                  alt="معاينة التعديل"
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                    }
                  }}
                  style={{
                    width: "68px",
                    height: "68px",
                    objectFit: "cover",
                    borderRadius: "8px",
                    flexShrink: 0
                  }}
                />
                <div style={{ fontSize: "0.9rem", color: "#334155" }}>
                  <div style={{ fontWeight: 700 }}>
                    {editProductForm.title.trim() || "اسم المنتج"}
                  </div>
                  <div style={{ color: "#2563eb", fontWeight: 600 }}>
                    {editProductForm.price || "750 EGP"} —{" "}
                    {editProductForm.condition}
                  </div>
                </div>
              </div>

              {editFormError && (
                <p
                  style={{ color: "#dc2626", margin: 0, fontSize: "0.9rem" }}
                >
                  {editFormError}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "6px"
                }}
              >
                <button
                  type="button"
                  className="ut-btn-delete"
                  onClick={() => setEditingProductId(null)}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="ut-add-btn"
                  disabled={isProcessingEditImage}
                >
                  حفظ التعديلات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
