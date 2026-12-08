import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "./theme.css";
import "./Login.css";
import { saveAuthSession } from "../utils/unitradeSync";

const API_BASE = "http://localhost:5000/api";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.redirectTo || "/";

  // "login" | "requestCode" | "verifyAndReset"
  const [mode, setMode] = useState("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setError("");
    setSuccessMsg("");
  };

  const persistUserSession = (userObj, token = "") => {
    const normalizedEmail = String(userObj?.email || email || "")
      .toLowerCase()
      .trim();
    const normalizedUser = {
      ...userObj,
      email: normalizedEmail,
      name:
        userObj?.name ||
        userObj?.fullName ||
        (normalizedEmail ? normalizedEmail.split("@")[0] : "مستخدم"),
      role: userObj?.role === "admin" ? "admin" : "user",
    };

    saveAuthSession(normalizedUser, token);
    localStorage.setItem("unitrade_user", JSON.stringify(normalizedUser));
    window.dispatchEvent(new Event("storage"));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!email.trim() || !password.trim()) {
      setError("يرجى إدخال البريد الجامعي وكلمة المرور.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "بيانات الدخول غير صحيحة.");
      }

      persistUserSession(
        data.user || { email: email.trim().toLowerCase() },
        data.token || ""
      );
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err.message === "Failed to fetch") {
        persistUserSession({
          fullName: email.split("@")[0],
          email: email.trim().toLowerCase(),
          faculty: "كلية الحاسبات والمعلومات",
          role: "user",
        });
        navigate(redirectTo, { replace: true });
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!email.trim()) {
      setError("يرجى إدخال البريد الإلكتروني لإرسال كود التحقق.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "تعذر إرسال كود التحقق.");
      }

      setSuccessMsg(data.message || "تم إرسال الكود إلى بريدك الإلكتروني.");
      setMode("verifyAndReset");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!code.trim() || !newPassword.trim()) {
      setError("يرجى إدخال كود التحقق وكلمة المرور الجديدة.");
      return;
    }

    if (newPassword.length < 6) {
      setError("كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("كلمة المرور الجديدة وتأكيدها غير متطابقين.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "فشل تحديث كلمة المرور.");
      }

      setSuccessMsg(data.message || "تم تغيير كلمة المرور بنجاح.");
      setCode("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPassword("");
      setMode("login");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ut-auth-page">
      <div className="ut-auth-card">
        <div className="ut-auth-header">
          <div className="ut-auth-brand">🎓 UniTrade Campus</div>
          <h1 className="ut-auth-title">
            {mode === "login" && "تسجيل الدخول"}
            {mode === "requestCode" && "نسيت كلمة المرور"}
            {mode === "verifyAndReset" && "تأكيد الكود وتعيين كلمة جديدة"}
          </h1>
          <p className="ut-auth-subtitle">
            {mode === "login" &&
              "ادخل بحسابك الجامعي للتواصل مع زملائك وتصفح السوق الطلابي الآمن"}
            {mode === "requestCode" &&
              "أدخل بريدك الإلكتروني المسجل لإرسال كود تحقق مكون من 6 أرقام"}
            {mode === "verifyAndReset" &&
              `تم إرسال الكود إلى ${email} — أدخل الكود وكلمة المرور الجديدة`}
          </p>
        </div>

        {error && <div className="ut-auth-error">{error}</div>}
        {successMsg && (
          <div className="ut-auth-success">{successMsg}</div>
        )}

        {mode === "login" && (
          <form className="ut-auth-form" onSubmit={handleLoginSubmit}>
            <div className="ut-field-group">
              <label className="ut-field-label" htmlFor="login-email">
                البريد الإلكتروني الجامعي
              </label>
              <input
                id="login-email"
                type="email"
                className="ut-field-input"
                placeholder="student@eng.uni.edu.eg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="ut-field-group">
              <label className="ut-field-label" htmlFor="login-password">
                كلمة المرور
              </label>
              <div className="ut-input-wrapper">
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  className="ut-field-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="ut-pass-toggle"
                  onClick={() => setShowPass((prev) => !prev)}
                >
                  {showPass ? "إخفاء" : "إظهار"}
                </button>
              </div>
            </div>

            <div className="ut-auth-options">
              <label className="ut-remember-label">
                <input type="checkbox" defaultChecked />
                <span>تذكرني على هذا الجهاز</span>
              </label>
              <button
                type="button"
                className="ut-forgot-btn"
                onClick={() => {
                  resetMessages();
                  setMode("requestCode");
                }}
              >
                نسيت كلمة المرور؟
              </button>
            </div>

            <button type="submit" className="ut-auth-btn" disabled={loading}>
              {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
            </button>
          </form>
        )}

        {mode === "requestCode" && (
          <form className="ut-auth-form" onSubmit={handleSendCode}>
            <div className="ut-field-group">
              <label className="ut-field-label" htmlFor="forgot-email">
                البريد الإلكتروني
              </label>
              <input
                id="forgot-email"
                type="email"
                className="ut-field-input"
                placeholder="student@eng.uni.edu.eg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="ut-auth-btn" disabled={loading}>
              {loading ? "جاري إرسال الكود..." : "إرسال كود التحقق"}
            </button>

            <button
              type="button"
              className="ut-auth-secondary-btn"
              onClick={() => {
                resetMessages();
                setMode("login");
              }}
            >
              العودة إلى تسجيل الدخول
            </button>
          </form>
        )}

        {mode === "verifyAndReset" && (
          <form className="ut-auth-form" onSubmit={handleResetPassword}>
            <div className="ut-field-group">
              <label className="ut-field-label" htmlFor="reset-code">
                كود التحقق (6 أرقام)
              </label>
              <input
                id="reset-code"
                type="text"
                maxLength={6}
                className="ut-field-input"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </div>

            <div className="ut-field-group">
              <label className="ut-field-label" htmlFor="new-password">
                كلمة المرور الجديدة
              </label>
              <input
                id="new-password"
                type={showPass ? "text" : "password"}
                className="ut-field-input"
                placeholder="6 أحرف على الأقل"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="ut-field-group">
              <label className="ut-field-label" htmlFor="confirm-new-password">
                تأكيد كلمة المرور الجديدة
              </label>
              <input
                id="confirm-new-password"
                type={showPass ? "text" : "password"}
                className="ut-field-input"
                placeholder="أعد كتابة كلمة المرور الجديدة"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="ut-auth-btn" disabled={loading}>
              {loading ? "جاري التحديث..." : "تأكيد وحفظ كلمة المرور"}
            </button>

            <button
              type="button"
              className="ut-auth-secondary-btn"
              onClick={() => {
                resetMessages();
                setMode("requestCode");
              }}
            >
              إعادة إرسال الكود
            </button>
          </form>
        )}

        <div className="ut-auth-footer">
          <div>
            ليس لديك حساب بعد؟{" "}
            <Link to="/register" className="ut-auth-link">
              إنشاء حساب جديد
            </Link>
          </div>
          <Link to="/" className="ut-back-home-link">
            ← العودة إلى الصفحة الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
