import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useStore } from "../context/StoreContext";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80";

const HERO_IMG =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80";

export default function Home() {
  const { user, addToCart, apiUrl } = useStore();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${apiUrl}/api/products`, {
          headers: user?.email ? { "x-user-email": user.email } : {},
        });
        if (res.ok && active) {
          const data = await res.json();
          setProducts(Array.isArray(data) ? data : []);
        }
      } catch {
        // تجاهل الخطأ المؤقت أثناء الجلب
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [apiUrl, user]);

  const handleAddToCart = async (product) => {
    const result = await addToCart(product);
    if (!result?.ok && result?.requireLogin) {
      navigate("/login");
    }
  };

  const categories = [
    { key: "all", label: "الكل" },
    { key: "books", label: "كتب ومراجع" },
    { key: "electronics", label: "إلكترونيات" },
    { key: "tools", label: "أدوات ومستلزمات" },
    { key: "other", label: "أخرى" },
  ];

  const visibleProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      (item.category || "other").toLowerCase() === selectedCategory;

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.description || "").toLowerCase().includes(q) ||
      (item.ownerName || "").toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="ut-page" dir="rtl">
      <Navbar />

      <section
        style={{
          background:
            "linear-gradient(120deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.82)), url('" +
            HERO_IMG +
            "') center/cover no-repeat",
          color: "#ffffff",
          padding: "56px 0",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div className="ut-container">
          <div style={{ maxWidth: "680px" }}>
            <span
              style={{
                display: "inline-block",
                background: "rgba(245, 158, 11, 0.2)",
                color: "#fbbf24",
                padding: "4px 14px",
                borderRadius: "999px",
                fontWeight: 700,
                fontSize: "0.85rem",
                marginBottom: "12px",
              }}
            >
              سوق طلاب الجامعة — UniTrade
            </span>
            <h1 style={{ margin: "0 0 12px", fontSize: "2.2rem", fontWeight: 800 }}>
              بيع واشتري الكتب والأدوات والمنتجات داخل الحرم الجامعي بسهولة
            </h1>
            <p style={{ margin: "0 0 22px", color: "#e2e8f0", fontSize: "1.02rem" }}>
              تصفح إعلانات الطلاب، افتح أي إعلان لمعرفة تفاصيله والدخول لصفحة صاحبه، أو أضفه إلى سلتك.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              {user ? (
                <Link to="/profile" className="ut-btn ut-btn--primary">
                  إضافة إعلان جديد / صفحتي
                </Link>
              ) : (
                <>
                  <Link to="/register" className="ut-btn ut-btn--primary">
                    ابدأ الآن — إنشاء حساب
                  </Link>
                  <Link to="/login" className="ut-btn ut-btn--ghost">
                    تسجيل الدخول
                  </Link>
                </>
              )}
              <Link to="/cart" className="ut-btn ut-btn--ghost">
                عرض السلة
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="ut-container ut-section">
        <div className="ut-page-header">
          <div>
            <h2 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 800 }}>
              المنتجات المتاحة
            </h2>
            <p className="ut-muted ut-small" style={{ margin: "4px 0 0" }}>
              اضغط على الإعلان أو اسمه لعرض التفاصيل والدخول لصفحة اللي رافع الإعلان.
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المنتج أو البائع..."
            style={{
              padding: "10px 14px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              minWidth: "250px",
              fontFamily: "inherit",
              background: "#ffffff",
            }}
          />
        </div>

        <div className="ut-filter-bar">
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              className={`ut-chip ${selectedCategory === cat.key ? "is-active" : ""}`}
              onClick={() => setSelectedCategory(cat.key)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="ut-card ut-empty-box">جاري تحميل المنتجات...</div>
        ) : visibleProducts.length === 0 ? (
          <div className="ut-card ut-empty-box">
            <h3 style={{ marginTop: 0 }}>لا توجد منتجات مطابقة</h3>
            <p className="ut-muted">
              جرّب تغيير كلمة البحث أو التصنيف، أو أضف منتجاً جديداً من صفحة البائع.
            </p>
          </div>
        ) : (
          <div className="ut-grid">
            {visibleProducts.map((item) => {
              const sellerKey = encodeURIComponent(
                (item.ownerEmail || item.ownerName || "student").trim().toLowerCase()
              );

              return (
                <article key={item._id} className="ut-card ut-product-card">
                  <Link to={`/product/${item._id}`}>
                    <img
                      src={item.image || FALLBACK_IMG}
                      alt={item.title}
                      className="ut-product-img"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                    />
                  </Link>

                  <div className="ut-product-body">
                    <div className="ut-product-top">
                      <span className="ut-status ut-status--approved">
                        {item.condition || "حالة جيدة"}
                      </span>
                      <strong className="ut-price">{item.price || "750 EGP"}</strong>
                    </div>

                    <h3 style={{ margin: "4px 0", fontSize: "1.1rem" }}>
                      <Link
                        to={`/product/${item._id}`}
                        style={{ color: "#0f172a", textDecoration: "none" }}
                      >
                        {item.title}
                      </Link>
                    </h3>

                    {item.description && (
                      <p className="ut-muted ut-small" style={{ margin: 0 }}>
                        {item.description}
                      </p>
                    )}

                    <p className="ut-muted ut-small" style={{ margin: "6px 0 0" }}>
                      رافع الإعلان:{" "}
                      <Link
                        to={`/seller/${sellerKey}`}
                        state={{
                          sellerProfile: {
                            fullName: item.ownerName || "طالب UniTrade",
                            email: item.ownerEmail || "",
                            faculty: "طالب جامعي",
                          },
                        }}
                        style={{ color: "#b45309", fontWeight: 700 }}
                      >
                        {item.ownerName || "طالب UniTrade"}
                      </Link>
                    </p>

                    <div className="ut-actions-row">
                      <Link
                        to={`/product/${item._id}`}
                        className="ut-btn ut-btn--outline ut-btn--sm"
                        style={{ flex: 1 }}
                      >
                        تفاصيل الإعلان
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleAddToCart(item)}
                        className="ut-btn ut-btn--primary ut-btn--sm"
                        style={{ flex: 1 }}
                      >
                        Add to cart
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
