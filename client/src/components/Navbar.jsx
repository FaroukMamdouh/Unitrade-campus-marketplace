import { Link, useLocation } from "react-router-dom";
import "./Navbar.css";

export default function Navbar() {
  const { pathname } = useLocation();
  const currentPath = pathname.toLowerCase();
  const isAuthRoute = currentPath === "/login" || currentPath === "/register";

  if (!isAuthRoute) {
    return null;
  }

  const loginLinkClass =
    currentPath === "/login" ? "btn-gold" : "nav-link";
  const registerLinkClass =
    currentPath === "/register" ? "btn-gold" : "nav-link";

  return (
    <header className="navbar">
      <Link to="/" className="logo">
        <span aria-hidden="true">🎓</span> UniTrade
      </Link>

      <div className="nav-actions">
        <Link to="/login" className={loginLinkClass}>
          تسجيل الدخول
        </Link>
        <Link to="/register" className={registerLinkClass}>
          حساب جديد
        </Link>
      </div>
    </header>
  );
}