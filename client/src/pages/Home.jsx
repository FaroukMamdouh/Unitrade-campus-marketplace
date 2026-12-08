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

const CATEGORY_TILES = [
  { key: "services", label: "خدمات طلابية", icon: "🎓" },
  { key: "housing", label: "أدوات السكن", icon: "🏠" },
  { key: "electronics", label: "الأجهزة الإلكترونية", icon: "💻" },
  { key: "books", label: "الكتب الدراسية", icon: "📚" }
];

const FACULTY_FILTERS = [
  "كلية الحاسبات والمعلومات",
  "كلية الهندسة",
  "كلية العلوم",
  "كلية التجارة"
];

const INITIAL_PRODUCTS = [
  {
    id: "sample-1",
    title: "MacBook Pro M1",
    price: "18,500 EGP",
    numericPrice: 18500,
    category: "electronics",
    condition: "حالة ممتازة",
    verifiedSeller: true,
    ownerEmail: "ahmed.m@eng.uni.edu.eg",
    ownerName: "Ahmed M.",
    ownerFaculty: "Faculty of Engineering",
    description:
      "جهاز MacBook Pro M1 بحالة ممتازة للبرمجة والمشاريع الجامعية، بطارية قوية ومع الشاحن الأصلي.",
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&q=80"
  },
  {
    id: "sample-2",
    title: "Calculus 9th Edition",
    price: "450 EGP",
    numericPrice: 450,
    category: "books",
    condition: "حالة جيدة",
    verifiedSeller: true,
    ownerEmail: "layla.m@sci.uni.edu.eg",
    ownerName: "Layla M.",
    ownerFaculty: "Faculty of Science",
    description:
      "مرجع Calculus الطبعة التاسعة بحالة جيدة جداً ومناسب لمقررات التفاضل والتكامل والرياضيات.",
    image:
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80"
  },
  {
    id: "sample-3",
    title: "Dorm Desk Lamp",
    price: "400 EGP",
    numericPrice: 400,
    category: "housing",
    condition: "حالة جيدة",
    verifiedSeller: true,
    ownerEmail: "omar.k@housing.uni.edu.eg",
    ownerName: "Omar K.",
    ownerFaculty: "كلية الهندسة",
    description:
      "إضاءة مكتب مريحة للمذاكرة والسكن الجامعي مع مستويات سطوع متعددة.",
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80"
  },
  {
    id: "sample-4",
    title: "Dorm Desk Cushion",
    price: "250 EGP",
    numericPrice: 250,
    category: "housing",
    condition: "حالة ممتازة",
    verifiedSeller: true,
    ownerEmail: "omar.a@housing.uni.edu.eg",
    ownerName: "Omar A.",
    ownerFaculty: "كلية التجارة",
    description:
      "وسادة مريحة للمكتب أو مقعد المذاكرة في السكن الجامعي بحالة نظيفة جداً.",
    image:
      "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=500&q=80"
  },
  {
    id: "sample-5",
    title: "كتاب Introduction to Algorithms",
    price: "650 EGP",
    numericPrice: 650,
    category: "books",
    condition: "حالة ممتازة",
    verifiedSeller: true,
    ownerEmail: "ahmed.hassan@sci.asu.edu.eg",
    ownerName: "أحمد حسن",
    ownerFaculty: "كلية الحاسبات والمعلومات",
    description:
      "النسخة الثالثة بحالة ممتازة جداً، لا يوجد بها أي كتابة أو تظليل، مناسب لمادة الخوارزميات.",
    image:
      "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=500&q=80"
  },
  {
    id: "sample-6",
    title: "آلة حاسبة علمية Casio fx-991EX",
    price: "900 EGP",
    numericPrice: 900,
    category: "electronics",
    condition: "حالة جيدة",
    verifiedSeller: true,
    ownerEmail: "mariam.ali@sci.asu.edu.eg",
    ownerName: "مريم علي",
    ownerFaculty: "كلية العلوم",
    description:
      "آلة حاسبة أصلية بالغطاء، تعمل بكفاءة عالية ومناسبة لامتحانات الرياضيات والإحصاء.",
    image:
      "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=500&q=80"
  }
];

function extractNumericPrice(priceVal) {
  if (typeof priceVal === "number" && Number.isFinite(priceVal)) return priceVal;
  const digits = String(priceVal || "").replace(/[^\d.]/g, "");
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 500;
}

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
  const source = raw.user && typeof raw.user === "object" ? raw.user : raw;
  const resolvedName =
    source.fullName ||
    source.name ||
    source.username ||
    (source.email ? source.email.split("@")[0] : DEFAULT_USER.fullName);

  return {
    ...DEFAULT_USER,
    ...source,
    fullName: resolvedName,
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

  // Sidebar Filters (Price, Faculty, Condition)
  const [maxPrice, setMaxPrice] = useState(20000);
  const [selectedFaculties, setSelectedFaculties] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [openSections, setOpenSections] = useState({
    price: true,
    faculty: true,
    condition: true
  });

  // Modals & Interactive States
  const [modalView, setModalView] = useState(null); // "details" | "seller" | "chat"
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeSeller, setActiveSeller] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [sellerReviewForm, setSellerReviewForm] = useState({
    stars: "5",
    comment: ""
  });
  const [activeSellerReviews, setActiveSellerReviews] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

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

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/products`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("API error"))))
      .then((apiProducts) => {
        if (!active || !Array.isArray(apiProducts)) return;
        const apiIds = new Set(apiProducts.map((p) => String(getProductId(p))));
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
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("API error"))))
      .then((dbList) => {
        if (!active || !Array.isArray(dbList)) return;
        setActiveSellerReviews(dbList);
        try {
          localStorage.setItem(`unitrade_reviews_${key}`, JSON.stringify(dbList));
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

  const currentUserKey = (user.email || user.fullName || "").trim().toLowerCase();

  const isOwnSeller = (sellerObj) => {
    if (!sellerObj || !currentUserKey) return false;
    return sellerObj.key === currentUserKey;
  };

  const toggleWishlist = (product) => {
    const targetId = String(getProductId(product));
    setWishlist((prev) => {
      const exists = prev.some((item) => String(getProductId(item)) === targetId);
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

  const toggleFacultyFilter = (facultyName) => {
    setSelectedFaculties((prev) =>
      prev.includes(facultyName)
        ? prev.filter((f) => f !== facultyName)
        : [...prev, facultyName]
    );
  };

  const toggleConditionFilter = (condName) => {
    setSelectedConditions((prev) =>
      prev.includes(condName)
        ? prev.filter((c) => c !== condName)
        : [...prev, condName]
    );
  };

  const resetAllFilters = () => {
    setSelectedCategory("all");
    setShowWishlistOnly(false);
    setSearchQuery("");
    setMaxPrice(20000);
    setSelectedFaculties([]);
    setSelectedConditions([]);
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
      const safeList = Array.isArray(existingSellerMsgs) ? existingSellerMsgs : [];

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
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.ownerName || "").toLowerCase().includes(q) ||
      (item.ownerFaculty || "").toLowerCase().includes(q);

    const matchesCategory =
      showWishlistOnly ||
      selectedCategory === "all" ||
      (item.category || "other") === selectedCategory;

    const itemPrice = extractNumericPrice(item.numericPrice ?? item.price);
    const matchesPrice = itemPrice <= maxPrice;

    const matchesFaculty =
      selectedFaculties.length === 0 ||
      selectedFaculties.some((fac) =>
        (item.ownerFaculty || "").toLowerCase().includes(fac.toLowerCase())
      );

    const matchesCondition =
      selectedConditions.length === 0 ||
      selectedConditions.includes(item.condition || "حالة جيدة");

    return (
      matchesSearch &&
      matchesCategory &&
      matchesPrice &&
      matchesFaculty &&
      matchesCondition
    );
  });

  return (
    <div className="ut-home-shell" dir="rtl">
      {/* Top Navbar matching image */}
      <header className="ut-market-header">
        <div className="ut-market-header-inner">
          <div className="ut-market-brand-group">
            <Link
              to="/"
              className="ut-market-logo"
              onClick={() => {
                setShowWishlistOnly(false);
                setSelectedCategory("all");
              }}
            >
              <span>UniTrade</span>
            </Link>

            <nav className="ut-market-top-nav">
              <button
                type="button"
                className={selectedCategory === "housing" ? "active" : ""}
                onClick={() => {
                  setShowWishlistOnly(false);
                  setSelectedCategory((prev) =>
                    prev === "housing" ? "all" : "housing"
                  );
                }}
              >
                المنتفات
              </button>
              <Link to="/profile">عن المنصة</Link>
            </nav>
          </div>

          <div className="ut-market-search-wrap">
            <span className="ut-search-leading-icon">🔍</span>
            <input
              type="text"
              className="ut-market-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن كتب، إلكترونيات، سكن..."
            />
            {searchQuery && (
              <button
                type="button"
                className="ut-search-clear-btn"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
              >
                ✕
              </button>
            )}
          </div>

          <div className="ut-market-user-group" ref={dropdownRef}>
            <div className="ut-market-nav-links">
              <Link
                to="/"
                onClick={() => {
                  setShowWishlistOnly(false);
                  setSelectedCategory("all");
                }}
              >
                الرئيسية
              </Link>
              <button
                type="button"
                onClick={() => setShowWishlistOnly((prev) => !prev)}
              >
                تصفح الكل {wishlist.length > 0 ? `(${wishlist.length})` : ""}
              </button>
            </div>

            <button
              type="button"
              className="ut-user-chip"
              onClick={() => setIsMenuOpen((prev) => !prev)}
            >
              <span>{user.fullName}</span>
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.fullName}
                  className="ut-user-chip-avatar"
                />
              ) : (
                <span className="ut-user-chip-fallback">
                  {(user.fullName || "U").trim().charAt(0).toUpperCase()}
                </span>
              )}
            </button>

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
                <button
                  type="button"
                  className="ut-dropdown-item"
                  onClick={() => {
                    setShowWishlistOnly((prev) => !prev);
                    setIsMenuOpen(false);
                  }}
                >
                  المفضلة ({wishlist.length})
                </button>
                <Link
                  to="/login"
                  className="ut-dropdown-item"
                  onClick={() => setIsMenuOpen(false)}
                >
                  تسجيل الدخول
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

      {/* Category Strip */}
      <section className="ut-categories-strip" aria-label="الأقسام الرئيسية">
        {CATEGORY_TILES.map((cat) => {
          const isSelected = !showWishlistOnly && selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              className={`ut-cat-tile ${isSelected ? "active" : ""}`}
              onClick={() => {
                setShowWishlistOnly(false);
                setSelectedCategory((prev) => (prev === cat.key ? "all" : cat.key));
              }}
            >
              <span className="ut-cat-icon-box">{cat.icon}</span>
              <span className="ut-cat-label">{cat.label}</span>
            </button>
          );
        })}
      </section>

      {/* Sidebar Filters + Main Showcase */}
      <div className="ut-workspace">
        <aside className="ut-filters-sidebar" aria-label="فلاتر البحث">
          {/* Price Filter */}
          <div className="ut-filter-block">
            <button
              type="button"
              className="ut-filter-header"
              onClick={() =>
                setOpenSections((prev) => ({ ...prev, price: !prev.price }))
              }
            >
              <span>Price</span>
              <span>{openSections.price ? "⌃" : "⌄"}</span>
            </button>
            {openSections.price && (
              <>
                <div className="ut-filter-sublabels">
                  <span>Price</span>
                  <span>Range</span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={20000}
                  step={100}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="ut-price-slider"
                />
                <div className="ut-price-readout">
                  <span>{maxPrice.toLocaleString()} EGP</span>
                  <span>400 EGP</span>
                </div>
              </>
            )}
          </div>

          {/* Faculty Filter */}
          <div className="ut-filter-block">
            <button
              type="button"
              className="ut-filter-header"
              onClick={() =>
                setOpenSections((prev) => ({ ...prev, faculty: !prev.faculty }))
              }
            >
              <span>Faculty</span>
              <span>{openSections.faculty ? "⌃" : "⌄"}</span>
            </button>
            {openSections.faculty && (
              <div className="ut-filter-options">
                {FACULTY_FILTERS.map((fac) => (
                  <label key={fac} className="ut-filter-check">
                    <input
                      type="checkbox"
                      checked={selectedFaculties.includes(fac)}
                      onChange={() => toggleFacultyFilter(fac)}
                    />
                    <span>{fac}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Condition Filter */}
          <div className="ut-filter-block">
            <button
              type="button"
              className="ut-filter-header"
              onClick={() =>
                setOpenSections((prev) => ({
                  ...prev,
                  condition: !prev.condition
                }))
              }
            >
              <span>Condition</span>
              <span>{openSections.condition ? "⌃" : "⌄"}</span>
            </button>
            {openSections.condition && (
              <div className="ut-filter-options">
                {["حالة ممتازة", "حالة جيدة", "جديدة"].map((cond) => (
                  <label key={cond} className="ut-filter-check">
                    <input
                      type="checkbox"
                      checked={selectedConditions.includes(cond)}
                      onChange={() => toggleConditionFilter(cond)}
                    />
                    <span>{cond}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="ut-reset-filters-btn"
            onClick={resetAllFilters}
          >
            إعادة ضبط الفلاتر
          </button>
        </aside>

        {/* Products Catalog */}
        <main>
          <div className="ut-catalog-header">
            <div className="ut-carousel-controls">
              <button
                type="button"
                className="ut-circle-nav-btn"
                title="السابق"
                onClick={() => {
                  setShowWishlistOnly(false);
                  setSelectedCategory("all");
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="ut-circle-nav-btn"
                title="المفضلة"
                onClick={() => setShowWishlistOnly((prev) => !prev)}
              >
                ★
              </button>
            </div>

            <div className="ut-catalog-heading-wrap">
              <h1 className="ut-catalog-main-title">
                {showWishlistOnly ? "قائمة المفضلة" : "سوقك الجامعي الآمن"}
              </h1>
              <Link to="/profile" className="ut-catalog-action-link">
                + أضف إعلانك
              </Link>
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="ut-showcase-grid">
              {filteredProducts.map((item) => {
                const itemId = getProductId(item);
                const saved = isInWishlist(item);
                return (
                  <article
                    key={itemId}
                    className="ut-showcase-card"
                    onClick={() => handleOpenProductDetails(item)}
                  >
                    <div className="ut-showcase-img-box">
                      <img
                        src={item.image || FALLBACK_IMAGE}
                        alt={item.title}
                        onError={(e) => {
                          if (e.currentTarget.src !== FALLBACK_IMAGE) {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }
                        }}
                      />
                      <span className="ut-verified-pill">✓ طالب موثق</span>
                    </div>

                    <h2 className="ut-showcase-title">{item.title}</h2>
                    <p className="ut-showcase-price">Price: {item.price}</p>
                    <p
                      className="ut-showcase-seller"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenSellerProfile(item);
                      }}
                    >
                      Seller:{" "}
                      <button type="button">{item.ownerName || "طالب"}</button>
                    </p>
                    <p className="ut-showcase-faculty">
                      {item.ownerFaculty || "كلية جامعية"}
                    </p>

                    <div
                      className="ut-showcase-footer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="ut-mini-action-btn"
                        onClick={() => handleOpenChat(item)}
                      >
                        شات
                      </button>
                      <button
                        type="button"
                        className={`ut-mini-action-btn ${saved ? "saved" : ""}`}
                        onClick={() => toggleWishlist(item)}
                      >
                        {saved ? "في المفضلة" : "حفظ"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "16px",
                textAlign: "center",
                padding: "40px 20px",
                color: "#64748b"
              }}
            >
              {showWishlistOnly
                ? "قائمة المفضلة فارغة حالياً."
                : "لا توجد إعلانات مطابقة للبحث أو الفلاتر المختارة."}
            </div>
          )}
        </main>
      </div>

      {/* Modal: Details / Seller Profile / Chat */}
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
                  {modalView === "seller" && `بروفايل البائع ${activeSeller?.name}`}
                  {modalView === "chat" && `محادثة مع ${activeSeller?.name}`}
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
                        {activeSeller?.email} • الحالة:{" "}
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
                    {isInWishlist(selectedProduct)
                      ? "في المفضلة"
                      : "أضف للمفضلة"}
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
                        {activeSeller.faculty} • عدد الإعلانات:{" "}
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
                            {p.price} • {p.condition || "حالة جيدة"}
                          </div>
                        </div>
                      </div>
                      <span className="ut-btn-edit" style={{ fontSize: "0.8rem" }}>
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
                      style={{ display: "flex", gap: "8px", alignItems: "center" }}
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
                              {rev.author} • {"★".repeat(rev.stars)}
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
                      لا توجد تقييمات لهذا البائع بعد، كن أول من يقيّمه.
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
                    بخصوص إعلان: <strong>{selectedProduct.title}</strong> (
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
