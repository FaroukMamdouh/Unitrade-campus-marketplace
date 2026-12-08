import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./theme.css";
import "./Register.css";
import { saveAuthSession } from "../utils/unitradeSync";

const API_BASE = "http://localhost:5000/api";

const FACULTIES = [
  "كلية الحاسبات والمعلومات",
  "كلية الهندسة",
  "كلية العلوم",
  "كلية التجارة",
  "كلية الآداب",
  "كلية الصيدلة / الطب"
];

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    faculty: FACULTIES[0],
    password: "",
    confirmPassword: "",
    acceptedTerms: true
  });

  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.fullName.trim() || !formData.email.trim()) {
      setError("يرجى إدخال الاسم الكامل والبريد الجامعي.");
      return;
    }

    if (formData.password.length < 6) {
      setError("يجب أن تكون كلمة المرور 6 أحرف على الأقل.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("كلمة المرور وتأكيدها غير متطابقين.");
      return;
    }

    if (!formData.acceptedTerms) {
      setError("يرجى الموافقة على قواعد استخدام السوق الجامعي.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          faculty: formData.faculty,
          password: formData.password
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "تعذر إنشاء الحساب، حاول مرة أخرى.");
      }

      saveAuthSession(
        data.user || {
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          faculty: formData.faculty
        },
        data.token || ""
      );
      navigate("/", { replace: true });
    } catch (err) {
      if (err.message === "Failed to fetch") {
        saveAuthSession({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          faculty: formData.faculty
        });
        navigate("/", { replace: true });
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ut-reg-page">
      <div className="ut-reg-card">
        <div className="ut-reg-header">
          <div className="ut-reg-badge">🎓 UniTrade Campus</div>
          <h1 className="ut-reg-title">إنشاء حساب طالب جديد</h1>
          <p className="ut-reg-subtitle">
            سجّل بياناتك الجامعية للبدء في بيع وشراء الكتب والأدوات داخل الحرم الجامعي
          </p>
        </div>

        {error && <div className="ut-reg-error">{error}</div>}

        <form className="ut-reg-form" onSubmit={handleSubmit}>
          <div className="ut-reg-group">
            <label className="ut-reg-label" htmlFor="reg-fullname">
              الاسم الكامل
            </label>
            <input
              id="reg-fullname"
              name="fullName"
              type="text"
              className="ut-reg-input"
              placeholder="مثال: فاروق ممدوح"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="ut-reg-group">
            <label className="ut-reg-label" htmlFor="reg-email">
              البريد الإلكتروني الجامعي
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className="ut-reg-input"
              placeholder="student@uni.edu.eg"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="ut-reg-group">
            <label className="ut-reg-label" htmlFor="reg-faculty">
              الكلية
            </label>
            <select
              id="reg-faculty"
              name="faculty"
              className="ut-reg-select"
              value={formData.faculty}
              onChange={handleChange}
            >
              {FACULTIES.map((fac) => (
                <option key={fac} value={fac}>
                  {fac}
                </option>
              ))}
            </select>
          </div>

          <div className="ut-reg-grid-2">
            <div className="ut-reg-group">
              <label className="ut-reg-label" htmlFor="reg-password">
                كلمة المرور
              </label>
              <div className="ut-reg-input-wrap">
                <input
                  id="reg-password"
                  name="password"
                  type={showPass ? "text" : "password"}
                  className="ut-reg-input"
                  placeholder="6 أحرف على الأقل"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="ut-reg-pass-btn"
                  onClick={() => setShowPass((prev) => !prev)}
                >
                  {showPass ? "إخفاء" : "إظهار"}
                </button>
              </div>
            </div>

            <div className="ut-reg-group">
              <label className="ut-reg-label" htmlFor="reg-confirm">
                تأكيد كلمة المرور
              </label>
              <input
                id="reg-confirm"
                name="confirmPassword"
                type={showPass ? "text" : "password"}
                className="ut-reg-input"
                placeholder="أعد كتابة كلمة المرور"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <label className="ut-reg-terms">
            <input
              type="checkbox"
              name="acceptedTerms"
              checked={formData.acceptedTerms}
              onChange={handleChange}
            />
            <span>
              أوافق على الالتزام بقواعد التعامل الآمن واللائحة الطلابية داخل منصة UniTrade.
            </span>
          </label>

          <button type="submit" className="ut-reg-submit" disabled={loading}>
            {loading ? "جاري إنشاء الحساب..." : "إنشاء الحساب"}
          </button>
        </form>

        <div className="ut-reg-footer">
          <div>
            لديك حساب بالفعل؟{" "}
            <Link to="/login" className="ut-reg-link">
              تسجيل الدخول
            </Link>
          </div>
          <Link to="/" className="ut-reg-back">
            ← العودة إلى الصفحة الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
