import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import "./Navbar.css";

export default function Navbar() {
  const { user, cartCount, logout } = useStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="ut-navbar" dir="rtl">
      <div className="ut-navbar-inner ut-container">
        <Link to="/" className="ut-brand">
          <span className="ut-brand-badge">🎓</span>
          <span>UniTrade</span>
        </Link>

        <nav className="ut-nav-links" aria-label="التنقل الرئيسي">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "is-active" : "")}>
            الصفحة الرئيسية
          </NavLink>
          <NavLink to="/cart" className={({ isActive }) => (isActive ? "is-active" : "")}>
            السلة ({cartCount})
          </NavLink>
          {user && (
            <NavLink to="/profile" className={({ isActive }) => (isActive ? "is-active" : "")}>
              صفحة البائع / الحساب
            </NavLink>
          )}
          {user?.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? "is-active" : "")}>
              لوحة الأدمن
            </NavLink>
          )}
        </nav>

        <div className="ut-nav-actions">
          {!user ? (
            <>
              <Link to="/login" className="ut-btn ut-btn--ghost ut-btn--sm">
                تسجيل الدخول
              </Link>
              <Link to="/register" className="ut-btn ut-btn--primary ut-btn--sm">
                إنشاء حساب
              </Link>
            </>
          ) : (
            <>
              <span className="ut-user-pill">
                {user.name} {user.role === "admin" ? "(أدمن)" : ""}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="ut-btn ut-btn--danger ut-btn--sm"
              >
                خروج
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
