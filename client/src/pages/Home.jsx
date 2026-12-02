import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./theme.css";

const API_BASE = "http://localhost:5000/api";

const DEFAULT_USER = {
  fullName: "طالب UniTrade",
  email: "",
  faculty: "لم يتم تحديد الكلية بعد",
  avatar: ""
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80";

const INITIAL_PRODUCTS = [
  {
    id: "sample-1",
    title: "كتاب Introduction to Algorithms",
    price: "650 EGP",
    category: "books",
    ownerEmail: "ahmed.hassan@sci.asu.edu.eg",
    condition: "حالة ممتازة",
    ownerName: "أحمد حسن",
    ownerFaculty: "كلية العلوم - رياضيات وعلوم حاسب",
    description:
      "النسخة الثالثة بحالة ممتازة جداً، لا يوجد به أي كتابة أو تظليل، مناسب لمادة الخوارزميات.",
    image:
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80"
  },
  {
    id: "sample-2",
    title: "آلة حاسبة علمية Casio fx-991EX",
    price: "900 EGP",
    condition: "حالة جيدة",
    ownerName: "مريم علي",
    category: "electronics",
    ownerEmail: "mariam.ali@sci.asu.edu.eg",
    ownerFaculty: "كلية العلوم",
    description:
      "آلة حاسبة أصلية بالغطاء، تعمل بكفاءة عالية ومناسبة لامتحانات الرياضيات والإحصاء.",
    image:
      "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=500&q=80"
  },
  {
    id: "sample-3",
    title: "لابتوب دراسي حالة ممتازة",
    price: "12500 EGP",
    category: "electronics",
    condition: "حالة ممتازة",
    ownerName: "كريم محمود",
    ownerEmail: "karim.mahmoud@sci.asu.edu.eg",
    ownerFaculty: "كلية الحاسبات والمعلومات",
    description:
      "مناسب للبرمجة وتشغيل بيئات التطوير وقواعد البيانات بسلاسة، البطارية بحالة ممتازة.",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&q=80"
  }
];

function getProductId(item) {
  return item?._id || item?.id;
}

function getReviewId(rev) {
  return rev?._id || rev?.id;
}

function getSellerKey(productOrSeller) {
  if (!productOrSeller) return "seller";
  return (
    productOrSeller.ownerEmail ||
    productOrSeller.email ||
    productOrSeller.ownerName ||
    productOrSeller.name ||
    "seller"
  )
    .trim()
    .toLowerCase();
}

function normalizeUser(raw) {
  if (!raw || typeof raw !== "object") return DEFAULT_USER;
  const source =
    raw.user && typeof raw.user === "object" ? raw.user : raw;
  return {
    ...DEFAULT_USER,
    ...source,
    fullName:
      source.fullName ||
      source.name ||
      source.username ||
      (source.email ? source.email.split("@")[0] : DEFAULT_USER.fullName),
    email: source.email || DEFAULT_USER.email,
    faculty: source.faculty || DEFAULT_USER.faculty,
    avatar: typeof source.avatar === "string" ? source.avatar : ""
  };
}

export default function Home() {
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const chatEndRef = useRef(null);

  const [user] = useState(() => {
    const saved = localStorage.getItem("unitrade_user");
    if (!saved) return DEFAULT_USER;
    try {
      return normalizeUser(JSON.parse(saved));
    } catch {
      return DEFAULT_USER;
    }
  });

  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  const [modalView, setModalView] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeSeller, setActiveSeller] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [sellerReviewForm, setSellerReviewForm] = useState({
    stars: "5",
    comment: ""
  });
  const [activeSellerReviews, setActiveSellerReviews] = useState([]);

  const [chatThreads, setChatThreads] = useState(() => {
    try {
      const saved = localStorage.getItem("unitrade_chat_threads");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem("unitrade_wishlist");
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/products`)
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error("API error"))
      )
      .then((apiProducts) => {
        if (!active || !Array.isArray(apiProducts)) return;
        const apiIds = new Set(
          apiProducts.map((p) => String(getProductId(p)))
        );
        const nonDuplicateSamples = INITIAL_PRODUCTS.filter(
          (s) => !apiIds.has(String(getProductId(s)))
        );
        setProducts([...apiProducts, ...nonDuplicateSamples]);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (modalView !== "seller" || !activeSeller?.key) return;
    let active = true;
    const key = activeSeller.key;

    let localList = [];
    try {
      const raw = localStorage.getItem(`unitrade_reviews_${key}`);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) localList = parsed;
    } catch {
      localList = [];
    }

    setActiveSellerReviews(localList);

    fetch(`${API_BASE}/reviews?targetKey=${encodeURIComponent(key)}`)
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error("API error"))
      )
      .then((dbList) => {
        if (!active || !Array.isArray(dbList)) return;
        setActiveSellerReviews(dbList);
        try {
          localStorage.setItem(
            `unitrade_reviews_${key}`,
            JSON.stringify(dbList)
          );
        } catch {}
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [modalView, activeSeller?.key]);

  useEffect(() => {
    try {
      localStorage.setItem("unitrade_wishlist", JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem("unitrade_chat_threads", JSON.stringify(chatThreads));
    } catch {}
  }, [chatThreads]);

  useEffect(() => {
    if (modalView === "chat" && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [modalView, chatThreads, activeSeller]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentUserKey = (user.email || user.fullName || "")
    .trim()
    .toLowerCase();

  const isOwnSeller = (sellerObj) => {
    if (!sellerObj || !currentUserKey) return false;
    return sellerObj.key === currentUserKey;
  };

  const toggleWishlist = (product) => {
    const targetId = String(getProductId(product));
    setWishlist((prev) => {
      const exists = prev.some(
        (item) => String(getProductId(item)) === targetId
      );
      if (exists) {
        return prev.filter((item) => String(getProductId(item)) !== targetId);
      }
      return [product, ...prev];
    });
  };

  const isInWishlist = (product) => {
    const targetId = String(getProductId(product));
    return wishlist.some((item) => String(getProductId(item)) === targetId);
  };

  const closeModal = () => {
    setModalView(null);
    setSelectedProduct(null);
    setActiveSeller(null);
    setChatInput("");
    setSellerReviewForm({ stars: "5", comment: "" });
    setActiveSellerReviews([]);
  };

  const buildSellerInfo = (product) => ({
    key: getSellerKey(product),
    name: product.ownerName || "طالب UniTrade",
    email: product.ownerEmail || "حساب جامعي موثق",
    faculty: product.ownerFaculty || "طالب جامعي"
  });

  const handleOpenProductDetails = (product) => {
    setSelectedProduct(product);
    setActiveSeller(buildSellerInfo(product));
    setModalView("details");
  };

  const handleOpenSellerProfile = (product) => {
    const sellerInfo = buildSellerInfo(product);
    if (isOwnSeller(sellerInfo)) {
      navigate("/profile");
      return;
    }
    setSelectedProduct(product);
    setActiveSeller(sellerInfo);
    setModalView("seller");
  };

  const handleOpenChat = (product) => {
    const sellerInfo = buildSellerInfo(product);
    if (isOwnSeller(sellerInfo)) {
      navigate("/profile");
      return;
    }
    setSelectedProduct(product);
    setActiveSeller(sellerInfo);
    setChatInput(
      `مرحباً ${sellerInfo.name}، مهتم بإعلان "${product.title}" (${product.price})، هل متاح؟`
    );
    setModalView("chat");
  };

  const handleSendChatMessage = (e) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || !activeSeller || isOwnSeller(activeSeller)) return;

    const nowTime = new Date().toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit"
    });

    const senderDisplayName = user.fullName || "طالب UniTrade";

    const newMessage = {
      id: Date.now(),
      fromMe: true,
      senderName: senderDisplayName,
      text: trimmed,
      time: nowTime,
      productTitle: selectedProduct?.title || ""
    };

    setChatThreads((prev) => {
      const existingList = Array.isArray(prev[activeSeller.key])
        ? prev[activeSeller.key]
        : [];
      return {
        ...prev,
        [activeSeller.key]: [...existingList, newMessage]
      };
    });

    try {
      const sellerInboxKey = `unitrade_messages_${activeSeller.key}`;
      const existingSellerMsgs = JSON.parse(
        localStorage.getItem(sellerInboxKey) || "[]"
      );
      const safeList = Array.isArray(existingSellerMsgs)
        ? existingSellerMsgs
        : [];
      localStorage.setItem(
        sellerInboxKey,
        JSON.stringify([
          {
            id: Date.now(),
            sender: senderDisplayName,
            senderKey: currentUserKey || "student",
            text: trimmed,
            time: nowTime
          },
          ...safeList
        ])
      );
    } catch {}

    setChatInput("");
  };

  const handleAddSellerReview = async (e) => {
    e.preventDefault();
    if (
      !activeSeller ||
      isOwnSeller(activeSeller) ||
      !sellerReviewForm.comment.trim()
    ) {
      return;
    }

    const numericStars = Math.min(
      5,
      Math.max(1, Number(sellerReviewForm.stars) || 5)
    );
    const payload = {
      targetKey: activeSeller.key,
      author: user.fullName || "طالب UniTrade",
      authorKey: currentUserKey || "student",
      stars: numericStars,
      comment: sellerReviewForm.comment.trim(),
      dateLabel: "اليوم"
    };

    let savedReview = {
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
        const created = await res.json();
        savedReview = { ...created, date: created.dateLabel || "اليوم" };
      }
    } catch {}

    const nextReviews = [savedReview, ...activeSellerReviews];
    setActiveSellerReviews(nextReviews);
    try {
      localStorage.setItem(
        `unitrade_reviews_${activeSeller.key}`,
        JSON.stringify(nextReviews)
      );
    } catch {}

    setSellerReviewForm({ stars: "5", comment: "" });
  };

  const handleLogout = () => {
    localStorage.removeItem("unitrade_user");
    setIsMenuOpen(false);
    navigate("/login");
  };

  const sellerProducts = activeSeller
    ? products.filter((item) => getSellerKey(item) === activeSeller.key)
    : [];

  const currentChatMessages = activeSeller
    ? chatThreads[activeSeller.key] || []
    : [];

  const sourceList = showWishlistOnly ? wishlist : products;

  const filteredProducts = sourceList.filter((item) => {
    const matchesSearch = (item.title || "")
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    const matchesCategory =
      showWishlistOnly ||
      selectedCategory === "all" ||
      (item.category || "other") === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="dashboard-wrapper" dir="rtl">
      <header className="ut-navbar">
        <div className="ut-nav-right">
          <Link to="/" className="ut-brand">
            <span className="ut-brand-icon"></span>
            <span>UniTrade</span>
          </Link>
          <nav className="ut-nav-links">
            <Link
              to="/"
              onClick={() => {
                setShowWishlistOnly(false);
                setSelectedCategory("all");
              }}
            >
              الرئيسية
            </Link>
            <Link to="/profile">ملفي الشخصي</Link>
            <button
              type="button"
              onClick={() => setShowWishlistOnly((prev) => !prev)}
              style={{
                background: showWishlistOnly ? "#2563eb" : "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "6px 12px",
                cursor: "pointer",
                fontWeight: 700,
                color: showWishlistOnly ? "#ffffff" : "#1e3a8a"
              }}
            >
              المفضلة ({wishlist.length})
            </button>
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

          <div className="ut-profile-dropdown-wrap" ref={dropdownRef}>
            <div className="ut-profile-trigger">
              <Link
                to="/profile"
                className="ut-mini-avatar"
                title="الملف الشخصي"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.fullName}
                    className="ut-mini-avatar"
                    style={{ objectFit: "cover" }}
                  />
                ) : (
                  <span
                    className="ut-mini-avatar"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "linear-gradient(135deg, #2563eb, #1e3a8a)",
                      color: "#ffffff",
                      fontWeight: 700
                    }}
                  >
                    {(user.fullName || "U").trim().charAt(0).toUpperCase()}
                  </span>
                )}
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
                  <strong>{user.fullName}</strong>
                  {user.email && <span>{user.email}</span>}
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
          <section className="ut-content-card" style={{ marginBottom: "20px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "16px"
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: "#0f172a" }}>
                  {showWishlistOnly ? "قائمة المفضلة" : "سوق الطلاب UniTrade"}
                </h2>
                <p
                  style={{
                    margin: "4px 0 0",
                    color: "#64748b",
                    fontSize: "0.95rem"
                  }}
                >
                  {showWishlistOnly
                    ? "المنتجات التي حفظتها في المفضلة."
                    : "اضغط على أي إعلان لعرض تفاصيله، أو على اسم البائع لرؤية بروفايله وتقييمه أو بدء شات."}
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "center",
                  flexWrap: "wrap"
                }}
              >
                {showWishlistOnly && (
                  <button
                    type="button"
                    className="ut-btn-edit"
                    onClick={() => setShowWishlistOnly(false)}
                  >
                    عرض كل المنتجات
                  </button>
                )}
                <Link
                  to="/profile"
                  className="ut-add-btn"
                  style={{ textDecoration: "none" }}
                >
                  + إدارة إعلاناتي
                </Link>
              </div>
            </div>

            {!showWishlistOnly && (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {[
                  { key: "all", label: "الكل" },
                  { key: "books", label: "كتب ومراجع" },
                  { key: "electronics", label: "إلكترونيات وأدوات" },
                  { key: "other", label: "أخرى" }
                ].map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    className={
                      selectedCategory === cat.key
                        ? "ut-add-btn"
                        : "ut-btn-edit"
                    }
                    onClick={() => setSelectedCategory(cat.key)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="ut-content-card">
            {filteredProducts.length > 0 ? (
              <div className="ut-products-grid">
                {filteredProducts.map((item) => {
                  const itemId = getProductId(item);
                  const saved = isInWishlist(item);
                  return (
                    <article
                      key={itemId}
                      className="ut-product-card"
                      onClick={() => handleOpenProductDetails(item)}
                      style={{ cursor: "pointer" }}
                      title="اضغط لعرض التفاصيل"
                    >
                      <div className="ut-product-img-wrap">
                        <img
                          src={item.image || FALLBACK_IMAGE}
                          alt={item.title}
                          onError={(e) => {
                            if (e.currentTarget.src !== FALLBACK_IMAGE) {
                              e.currentTarget.src = FALLBACK_IMAGE;
                            }
                          }}
                        />
                      </div>

                      <h3 className="ut-product-title">{item.title}</h3>
                      <p className="ut-product-price">{item.price}</p>
                      <p
                        className="ut-product-condition"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenSellerProfile(item);
                        }}
                      >
                        {item.condition || "حالة جيدة"}
                        {item.ownerName ? (
                          <>
                            {" "}
                            <span
                              style={{
                                color: "#2563eb",
                                fontWeight: 700,
                                textDecoration: "underline"
                              }}
                              title="اضغط لفتح بروفايل البائع وإعلاناته وتقييمه"
                            >
                              {item.ownerName}
                            </span>
                          </>
                        ) : null}
                      </p>

                      <div
                        className="ut-product-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="ut-btn-edit"
                          onClick={() => handleOpenProductDetails(item)}
                        >
                          التفاصيل
                        </button>
                        <button
                          type="button"
                          className={saved ? "ut-add-btn" : "ut-btn-edit"}
                          onClick={() => toggleWishlist(item)}
                        >
                          {saved ? "في المفضلة" : "المفضلة"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  textAlign: "center",
                  padding: "36px 16px",
                  color: "#64748b"
                }}
              >
                {showWishlistOnly
                  ? "قائمة المفضلة فارغة حالياً."
                  : "لا توجد إعلانات مطابقة للبحث أو الفئة المختارة."}
              </div>
            )}
          </section>
        </div>
      </main>

      {modalView && selectedProduct && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000
          }}
          onClick={closeModal}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              width: "100%",
              borderRadius: "16px",
              maxWidth: "560px",
              padding: "24px",
              boxShadow: "0 20px 45px rgba(0, 0, 0, 0.25)",
              maxHeight: "90vh",
              overflowY: "auto"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "10px",
                gap: "8px"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {modalView !== "details" && (
                  <button
                    type="button"
                    className="ut-btn-edit"
                    onClick={() => setModalView("details")}
                    style={{ padding: "4px 10px", fontSize: "0.85rem" }}
                  >
                    رجوع للتفاصيل
                  </button>
                )}
                <h3 style={{ margin: 0, color: "#0f172a" }}>
                  {modalView === "details" && "تفاصيل الإعلان"}
                  {modalView === "seller" && `بروفايل البائع ${activeSeller?.name || ""}`}
                  {modalView === "chat" && `محادثة مع ${activeSeller?.name || ""}`}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeModal}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "1.25rem",
                  cursor: "pointer",
                  color: "#64748b"
                }}
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>

            {modalView === "details" && (
              <>
                <img
                  src={selectedProduct.image || FALLBACK_IMAGE}
                  alt={selectedProduct.title}
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_IMAGE) {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }
                  }}
                  style={{
                    width: "100%",
                    height: "220px",
                    objectFit: "cover",
                    borderRadius: "12px",
                    marginBottom: "16px"
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    marginBottom: "10px"
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: "1.3rem", color: "#0f172a" }}>
                    {selectedProduct.title}
                  </h2>
                  <span
                    style={{
                      background: "#eff6ff",
                      color: "#1d4ed8",
                      padding: "6px 12px",
                      borderRadius: "999px",
                      fontWeight: 700
                    }}
                  >
                    {selectedProduct.price}
                  </span>
                </div>

                <p style={{ margin: "0 0 14px", color: "#475569", lineHeight: 1.6 }}>
                  {selectedProduct.description ||
                    "منتج معروض من أحد طلاب الجامعة بحالة جيدة وجاهز للتسليم داخل الحرم الجامعي."}
                </p>

                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "14px",
                    marginBottom: "16px"
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "#64748b",
                      marginBottom: "6px"
                    }}
                  >
                    بيانات الناشر (اضغط على الاسم لعرض بروفايله وتقييمه)
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "40px",
                        height: "40px",
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #2563eb, #1e3a8a)",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700
                      }}
                    >
                      {(activeSeller?.name || "U").trim().charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => handleOpenSellerProfile(selectedProduct)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          fontWeight: 700,
                          color: "#1d4ed8",
                          textDecoration: "underline",
                          cursor: "pointer",
                          fontSize: "1rem"
                        }}
                      >
                        {activeSeller?.name}
                      </button>
                      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                        {activeSeller?.email} — الحالة:{" "}
                        {selectedProduct.condition || "حالة جيدة"}
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                    justifyContent: "flex-end"
                  }}
                >
                  <button
                    type="button"
                    className={
                      isInWishlist(selectedProduct) ? "ut-add-btn" : "ut-btn-edit"
                    }
                    onClick={() => toggleWishlist(selectedProduct)}
                  >
                    {isInWishlist(selectedProduct) ? "في المفضلة" : "أضف للمفضلة"}
                  </button>

                  {isOwnSeller(activeSeller) ? (
                    <Link
                      to="/profile"
                      className="ut-add-btn"
                      style={{ textDecoration: "none" }}
                    >
                      إدارة إعلاني في البروفايل
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="ut-add-btn"
                      onClick={() => handleOpenChat(selectedProduct)}
                    >
                      فتح الشات مع البائع
                    </button>
                  )}
                </div>
              </>
            )}

            {modalView === "seller" && activeSeller && (
              <div>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "16px",
                    marginBottom: "16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #2563eb, #1e3a8a)",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: "1.15rem"
                      }}
                    >
                      {activeSeller.name.trim().charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div
                        style={{
                          fontWeight: 700,
                          color: "#0f172a",
                          fontSize: "1.05rem"
                        }}
                      >
                        {activeSeller.name}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                        {activeSeller.email}
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#475569" }}>
                        {activeSeller.faculty} — عدد الإعلانات:{" "}
                        {sellerProducts.length}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <Link
                      to={`/seller/${encodeURIComponent(activeSeller.key)}`}
                      state={{
                        sellerProfile: {
                          fullName: activeSeller.name,
                          email: activeSeller.email,
                          faculty: activeSeller.faculty
                        }
                      }}
                      className="ut-btn-edit"
                      style={{ textDecoration: "none" }}
                      onClick={closeModal}
                    >
                      صفحة البروفايل الكاملة
                    </Link>
                    <button
                      type="button"
                      className="ut-add-btn"
                      onClick={() => handleOpenChat(selectedProduct)}
                    >
                      شات مع {activeSeller.name}
                    </button>
                  </div>
                </div>

                <h4 style={{ margin: "0 0 10px", color: "#0f172a" }}>
                  إعلانات {activeSeller.name} ({sellerProducts.length})
                </h4>
                <div style={{ display: "grid", gap: "10px", marginBottom: "18px" }}>
                  {sellerProducts.map((p) => (
                    <div
                      key={getProductId(p)}
                      onClick={() => handleOpenProductDetails(p)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "10px",
                        cursor: "pointer",
                        background: "#fff"
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px"
                        }}
                      >
                        <img
                          src={p.image || FALLBACK_IMAGE}
                          alt={p.title}
                          style={{
                            width: "54px",
                            height: "54px",
                            objectFit: "cover",
                            borderRadius: "8px"
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>
                            {p.title}
                          </div>
                          <div
                            style={{
                              fontSize: "0.85rem",
                              color: "#2563eb",
                              fontWeight: 600
                            }}
                          >
                            {p.price} — {p.condition || "حالة جيدة"}
                          </div>
                        </div>
                      </div>
                      <span
                        className="ut-btn-edit"
                        style={{ fontSize: "0.8rem" }}
                      >
                        عرض
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "14px"
                  }}
                >
                  <h4 style={{ margin: "0 0 10px", color: "#0f172a" }}>
                    تقييم {activeSeller.name} ({activeSellerReviews.length})
                  </h4>

                  <form
                    onSubmit={handleAddSellerReview}
                    style={{
                      display: "grid",
                      gap: "8px",
                      background: "#f8fafc",
                      padding: "12px",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      marginBottom: "12px"
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "center"
                      }}
                    >
                      <label style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                        تقييمك:
                      </label>
                      <select
                        value={sellerReviewForm.stars}
                        onChange={(e) =>
                          setSellerReviewForm({
                            ...sellerReviewForm,
                            stars: e.target.value
                          })
                        }
                        style={{
                          padding: "6px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: "#fff"
                        }}
                      >
                        <option value="5">5 نجوم (ممتاز)</option>
                        <option value="4">4 نجوم (جيد جداً)</option>
                        <option value="3">3 نجوم (جيد)</option>
                        <option value="2">2 نجمة (مقبول)</option>
                        <option value="1">1 نجمة (ضعيف)</option>
                      </select>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        type="text"
                        value={sellerReviewForm.comment}
                        onChange={(e) =>
                          setSellerReviewForm({
                            ...sellerReviewForm,
                            comment: e.target.value
                          })
                        }
                        placeholder={`اكتب تقييمك عن التعامل مع ${activeSeller.name}...`}
                        style={{
                          flex: 1,
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1"
                        }}
                      />
                      <button type="submit" className="ut-add-btn">
                        إرسال التقييم
                      </button>
                    </div>
                  </form>

                  {activeSellerReviews.length > 0 ? (
                    <div style={{ display: "grid", gap: "8px" }}>
                      {activeSellerReviews.map((rev) => (
                        <div
                          key={getReviewId(rev)}
                          style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "10px",
                            padding: "10px 12px",
                            background: "#fff"
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "0.84rem",
                              color: "#64748b",
                              marginBottom: "4px"
                            }}
                          >
                            <strong style={{ color: "#0f172a" }}>
                              {rev.author} — {"★".repeat(rev.stars)}
                            </strong>
                            <span>{rev.dateLabel || rev.date || "اليوم"}</span>
                          </div>
                          <p
                            style={{
                              margin: 0,
                              color: "#334155",
                              fontSize: "0.92rem"
                            }}
                          >
                            {rev.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p
                      style={{
                        margin: 0,
                        fontSize: "0.88rem",
                        color: "#64748b"
                      }}
                    >
                      لا توجد تقييمات لهذا البائع بعد، كن أول من يقيمه.
                    </p>
                  )}
                </div>
              </div>
            )}

            {modalView === "chat" && activeSeller && (
              <div>
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: "10px",
                    padding: "10px 12px",
                    marginBottom: "12px",
                    fontSize: "0.88rem",
                    color: "#1e3a8a",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    flexWrap: "wrap"
                  }}
                >
                  <span>
                    بخصوص إعلان:{" "}
                    <strong>{selectedProduct.title}</strong> (
                    {selectedProduct.price})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenSellerProfile(selectedProduct)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#1d4ed8",
                      textDecoration: "underline",
                      cursor: "pointer",
                      fontWeight: 700,
                      padding: 0
                    }}
                  >
                    بروفايل البائع
                  </button>
                </div>

                <div
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "12px",
                    height: "240px",
                    overflowY: "auto",
                    background: "#f8fafc",
                    marginBottom: "12px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px"
                  }}
                >
                  {currentChatMessages.length === 0 ? (
                    <div
                      style={{
                        margin: "auto",
                        textAlign: "center",
                        color: "#64748b",
                        fontSize: "0.9rem"
                      }}
                    >
                      ابدأ المحادثة مع <strong>{activeSeller.name}</strong> بخصوص
                      الإعلان.
                    </div>
                  ) : (
                    currentChatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: msg.fromMe ? "flex-start" : "flex-end",
                          background: msg.fromMe ? "#2563eb" : "#ffffff",
                          color: msg.fromMe ? "#ffffff" : "#0f172a",
                          border: msg.fromMe ? "none" : "1px solid #e2e8f0",
                          borderRadius: "12px",
                          padding: "8px 12px",
                          maxWidth: "82%"
                        }}
                      >
                        <div style={{ fontSize: "0.92rem", lineHeight: 1.5 }}>
                          {msg.text}
                        </div>
                        <div
                          style={{
                            fontSize: "0.72rem",
                            opacity: 0.8,
                            marginTop: "4px",
                            textAlign: "left"
                          }}
                        >
                          {msg.time}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSendChatMessage}
                  style={{ display: "flex", gap: "8px" }}
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="اكتب رسالتك هنا..."
                    style={{
                      flex: 1,
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "0.95rem"
                    }}
                  />
                  <button type="submit" className="ut-add-btn">
                    إرسال
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}