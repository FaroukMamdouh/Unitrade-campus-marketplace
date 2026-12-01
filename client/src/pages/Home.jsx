
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./styles/theme.css";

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
    condition: "حالة ممتازة",
    category: "books",
    ownerName: "أحمد حسن",
    ownerEmail: "ahmed.hassan@sci.asu.edu.eg",
    ownerFaculty: "كلية العلوم - رياضيات وعلوم حاسب",
    description:
      "النسخة الثالثة بحالة ممتازة جدًا، لا يوجد به أي كتابة أو تظليل، مناسب لمادة الخوارزميات.",
    image:
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80"
  },
  {
    id: "sample-2",
    title: "آلة حاسبة علمية Casio fx-991EX",
    price: "900 EGP",
    condition: "حالة جيدة",
    category: "electronics",
    ownerName: "مريم علي",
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
    condition: "حالة ممتازة",
    category: "electronics",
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
  const source = raw.user && typeof raw.user === "object" ? raw.user : raw;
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
  const [sellerReviewForm, setSellerReviewForm] = useState({ stars: "5", comment: "" });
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
      `مرحبًا ${sellerInfo.name}، مهتم بإعلان "${product.title}" (${product.price})، هل متاح؟`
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
    if (!activeSeller || isOwnSeller(activeSeller) || !sellerReviewForm.comment.trim()) {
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
            <span className="ut-brand-icon">🎓</span>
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
