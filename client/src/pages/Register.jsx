import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Input from "../components/Input";
import Button from "../components/Button";
import { validateRegister } from "../utils/validators";
import { useStore } from "../context/StoreContext";
import "./Register.css";

const initialValues = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "student",
};

export default function Register() {
  const navigate = useNavigate();
  const { setUser, apiUrl, showToast } = useStore();
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [serverSuccess, setServerSuccess] = useState("");

  const errors = validateRegister(values);
  const visibleError = (name) =>
    touched[name] || submitted ? errors[name] : "";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setServerError("");
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError("");
    setServerSuccess("");

    if (Object.keys(errors).length > 0) return;

    const cleanFullName = values.fullName.trim();
    const cleanEmail = values.email.trim();

    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: cleanFullName,
          name: cleanFullName,
          email: cleanEmail,
          password: values.password,
          role: values.role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(data.message || "تعذر إنشاء الحساب، تأكد من البيانات.");
        setLoading(false);
        return;
      }

      const userToSave = data.user || {
        name: cleanFullName,
        fullName: cleanFullName,
        email: cleanEmail,
        role: values.role,
        cart: [],
      };

      setUser(userToSave);
      showToast("تم إنشاء حسابك في UniTrade بنجاح ✓", "success");
      setServerSuccess(data.message || "تم إنشاء حسابك بنجاح ✔ جاري تحويلك...");
      setLoading(false);
      navigate("/profile");
    } catch (err) {
      setServerError(
        "تعذر الاتصال بالسيرفر. تأكد أن الـ backend شغال على المنفذ 5000."
      );
      setLoading(false);
    }
  };

  return (
    <div className="ut-page" dir="rtl">
      <Navbar />
      <main className="ut-container ut-section" style={{ maxWidth: "480px" }}>
        <section className="ut-card" style={{ padding: "28px" }}>
          <header style={{ marginBottom: 18 }}>
            <h1 style={{ margin: "0 0 6px", fontSize: "1.6rem", fontWeight: 800 }}>
              أنشئ حسابك في UniTrade
            </h1>
            <p className="ut-muted" style={{ margin: 0, fontSize: "0.95rem" }}>
              بِع واشترِ الكتب والأجهزة والأدوات مع زملائك الطلاب.
            </p>
          </header>

          {serverSuccess && (
            <div
              className="ut-status ut-status--approved"
              role="status"
              style={{ marginBottom: 14, padding: 10 }}
            >
              {serverSuccess}
            </div>
          )}

          {serverError && (
            <div
              className="ut-status ut-status--rejected"
              role="alert"
              style={{ marginBottom: 14, padding: 10 }}
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={{ display: "grid", gap: 12 }}>
            <Input
              label="الاسم بالكامل"
              name="fullName"
              value={values.fullName}
              onChange={handleChange}
              onBlur={handleBlur}
              error={visibleError("fullName")}
              placeholder="اسم الطالب"
              autoComplete="name"
            />

            <Input
              label="البريد الإلكتروني"
              name="email"
              type="email"
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              error={visibleError("email")}
              placeholder="name@example.com"
              autoComplete="email"
            />

            <div>
              <label
                htmlFor="role"
                style={{ display: "block", fontWeight: 700, marginBottom: 6 }}
              >
                نوع الحساب
              </label>
              <select
                id="role"
                name="role"
                value={values.role}
                onChange={handleChange}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  fontFamily: "inherit",
                  background: "#ffffff",
                }}
              >
                <option value="student">طالب (مشتري وبائع)</option>
                <option value="seller">بائع جامعي</option>
              </select>
            </div>

            <Input
              label="كلمة المرور"
              name="password"
              type="password"
              value={values.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={visibleError("password")}
              placeholder="8 أحرف على الأقل وفيها رقم"
              autoComplete="new-password"
            />

            <Input
              label="تأكيد كلمة المرور"
              name="confirmPassword"
              type="password"
              value={values.confirmPassword}
              onChange={handleChange}
              onBlur={handleBlur}
              error={visibleError("confirmPassword")}
              placeholder="أعد كتابة كلمة المرور"
              autoComplete="new-password"
            />

            <Button type="submit" disabled={loading}>
              {loading ? "جاري إنشاء الحساب..." : "إنشاء الحساب"}
            </Button>
          </form>

          <p style={{ marginTop: 16, marginBottom: 0, textAlign: "center" }}>
            عندك حساب بالفعل؟{" "}
            <Link to="/login" style={{ fontWeight: 700, color: "#b45309" }}>
              سجّل الدخول
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
