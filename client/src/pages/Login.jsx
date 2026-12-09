import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useStore } from "../context/StoreContext";

export default function Login() {
  const { setUser, apiUrl, showToast } = useStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // "login" | "forgot" | "reset"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sentCodeHint, setSentCodeHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "بيانات الدخول غير صحيحة");
        return;
      }
      setUser(data.user);
      showToast(`أهلاً بكِ يا ${data.user.name} ✓`, "success");
      navigate(data.user.role === "admin" ? "/admin" : "/");
    } catch {
      setErrorMsg("تعذر الاتصال بالسيرفر");
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setSentCodeHint("");
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "تعذر إرسال الكود");
        return;
      }
      setInfoMsg(data.message || "تم إرسال الكود");
      if (data.resetCode) {
        setSentCodeHint(data.resetCode);
        setCode(data.resetCode);
      }
      setMode("reset");
    } catch {
      setErrorMsg("تعذر الاتصال بالسيرفر");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "تعذر تغيير كلمة المرور");
        return;
      }
      showToast("تم تغيير كلمة المرور بنجاح، سجلي الدخول الآن ✓", "success");
      setPassword("");
      setNewPassword("");
      setCode("");
      setMode("login");
    } catch {
      setErrorMsg("تعذر الاتصال بالسيرفر");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ut-page" dir="rtl">
      <Navbar />
      <main className="ut-container ut-section" style={{ maxWidth: "480px" }}>
        <div className="ut-card" style={{ padding: "28px" }}>
          {mode === "login" && (
            <>
              <h1 style={{ marginTop: 0 }}>تسجيل الدخول</h1>
              <p className="ut-muted">ادخلي بيانات حسابك في UniTrade</p>

              {errorMsg && (
                <div className="ut-status ut-status--rejected" style={{ marginBottom: 14, padding: 10 }}>
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleLogin} style={{ display: "grid", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@university.edu"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                    كلمة المرور
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg("");
                      setInfoMsg("");
                      setMode("forgot");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#b45309",
                      fontWeight: 700,
                      cursor: "pointer",
                      padding: 0,
                      fontFamily: "inherit",
                    }}
                  >
                    نسيت كلمة المرور؟
                  </button>
                  <Link to="/register" style={{ fontWeight: 700, color: "#0f172a" }}>
                    إنشاء حساب جديد
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="ut-btn ut-btn--primary ut-btn--full"
                >
                  {loading ? "جاري الدخول..." : "دخول"}
                </button>
              </form>
            </>
          )}

          {mode === "forgot" && (
            <>
              <h1 style={{ marginTop: 0 }}>استرجاع كلمة المرور</h1>
              <p className="ut-muted">هنبعت كود تحقق مكون من 6 أرقام لحسابك</p>

              {errorMsg && (
                <div className="ut-status ut-status--rejected" style={{ marginBottom: 14, padding: 10 }}>
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSendCode} style={{ display: "grid", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                    البريد الإلكتروني المسجل
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@university.edu"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="ut-btn ut-btn--primary ut-btn--full"
                >
                  {loading ? "جاري الإرسال..." : "إرسال الكود"}
                </button>

                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="ut-btn ut-btn--outline ut-btn--full"
                >
                  الرجوع لتسجيل الدخول
                </button>
              </form>
            </>
          )}

          {mode === "reset" && (
            <>
              <h1 style={{ marginTop: 0 }}>إدخال الكود وتعيين كلمة مرور جديدة</h1>
              {infoMsg && (
                <div className="ut-status ut-status--approved" style={{ marginBottom: 12, padding: 10 }}>
                  {infoMsg}
                  {sentCodeHint && (
                    <div style={{ marginTop: 6 }}>
                      كود التحقق التجريبي: <strong>{sentCodeHint}</strong>
                    </div>
                  )}
                </div>
              )}

              {errorMsg && (
                <div className="ut-status ut-status--rejected" style={{ marginBottom: 14, padding: 10 }}>
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleResetPassword} style={{ display: "grid", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                    كود التحقق (6 أرقام)
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                    كلمة المرور الجديدة
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="6 أحرف على الأقل"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #cbd5e1",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="ut-btn ut-btn--primary ut-btn--full"
                >
                  {loading ? "جاري التحديث..." : "تغيير كلمة المرور"}
                </button>

                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="ut-btn ut-btn--outline ut-btn--full"
                >
                  إلغاء
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
