import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useStore } from "../context/StoreContext";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80";

export default function AdminDashboard() {
  const { user, apiUrl, showToast } = useStore();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");

  const loadAllProducts = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/products`, {
        headers: { "x-user-email": user.email },
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      }
    } catch {
      showToast("تعذر تحميل الإعلانات والمنتجات", "error");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, user, showToast]);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (user.role !== "admin") {
      showToast("هذه الصفحة مخصصة للأدمن فقط", "error");
      navigate("/profile");
      return;
    }
    loadAllProducts();
  }, [user, navigate, loadAllProducts, showToast]);

  const handleStatusChange = async (productId, nextStatus) => {
    try {
      const res = await fetch(`${apiUrl}/api/products/${productId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": user.email,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "تعذر تحديث حالة الإعلان", "error");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? { ...p, status: nextStatus } : p))
      );
      showToast("تم تحديث حالة الإعلان بنجاح", "success");
    } catch {
      showToast("حدث خطأ أثناء التحديث", "error");
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      const res = await fetch(`${apiUrl}/api/products/${productId}`, {
        method: "DELETE",
        headers: { "x-user-email": user.email },
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "تعذر حذف الإعلان", "error");
        return;
      }
      setProducts((prev) => prev.filter((p) => p._id !== productId));
      showToast("تم حذف الإعلان نهائيًا", "success");
    } catch {
      showToast("حدث خطأ أثناء الحذف", "error");
    }
  };

  const filteredProducts =
    filterStatus === "all"
      ? products
      : products.filter((p) => (p.status || "approved") === filterStatus);

  return (
    <div className="ut-page" dir="rtl">
      <Navbar />
      <main className="ut-container ut-section">
        <div className="ut-page-header">
          <div>
            <h1>لوحة تحكم الأدمن — إدارة الإعلانات</h1>
            <p className="ut-muted">
              مراجعة واعتماد أو رفض أو حذف إعلانات المستخدمين والبائعين
            </p>
          </div>
          <Link to="/" className="ut-btn ut-btn--outline">
            عرض المتجر
          </Link>
        </div>

        <div className="ut-filter-bar">
          <button
            type="button"
            className={`ut-chip ${filterStatus === "all" ? "is-active" : ""}`}
            onClick={() => setFilterStatus("all")}
          >
            الكل ({products.length})
          </button>
          <button
            type="button"
            className={`ut-chip ${filterStatus === "approved" ? "is-active" : ""}`}
            onClick={() => setFilterStatus("approved")}
          >
            معتمد
          </button>
          <button
            type="button"
            className={`ut-chip ${filterStatus === "pending" ? "is-active" : ""}`}
            onClick={() => setFilterStatus("pending")}
          >
            قيد المراجعة
          </button>
          <button
            type="button"
            className={`ut-chip ${filterStatus === "rejected" ? "is-active" : ""}`}
            onClick={() => setFilterStatus("rejected")}
          >
            مرفوض
          </button>
        </div>

        {loading ? (
          <div className="ut-card ut-empty-box">جاري تحميل الإعلانات...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="ut-card ut-empty-box">لا توجد إعلانات في هذا القسم.</div>
        ) : (
          <div className="ut-grid">
            {filteredProducts.map((item) => (
              <div key={item._id} className="ut-card ut-product-card">
                <img
                  src={item.image || FALLBACK_IMG}
                  alt={item.title}
                  className="ut-product-img"
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMG;
                  }}
                />
                <div className="ut-product-body">
                  <div className="ut-product-top">
                    <span className={`ut-status ut-status--${item.status || "approved"}`}>
                      {item.status === "pending"
                        ? "قيد المراجعة"
                        : item.status === "rejected"
                        ? "مرفوض"
                        : "معتمد"}
                    </span>
                    <strong className="ut-price">{item.price}</strong>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="ut-muted ut-small">
                    البائع: {item.ownerName || "مستخدم"} ({item.ownerEmail})
                  </p>
                  <div className="ut-actions-row">
                    <button
                      type="button"
                      className="ut-btn ut-btn--success ut-btn--sm"
                      onClick={() => handleStatusChange(item._id, "approved")}
                    >
                      اعتماد
                    </button>
                    <button
                      type="button"
                      className="ut-btn ut-btn--warning ut-btn--sm"
                      onClick={() => handleStatusChange(item._id, "rejected")}
                    >
                      رفض
                    </button>
                    <button
                      type="button"
                      className="ut-btn ut-btn--danger ut-btn--sm"
                      onClick={() => handleDeleteProduct(item._id)}
                    >
                      حذف
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
