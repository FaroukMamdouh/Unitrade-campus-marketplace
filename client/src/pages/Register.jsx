import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Input from "../components/Input.jsx";
import Button from "../components/Button.jsx";
import { validateRegister } from "../utils/validators.js";
import "./Register.css";

const initialValues = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function Register() {
  const navigate = useNavigate();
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
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: cleanFullName,
          name: cleanFullName,
          email: cleanEmail,
          password: values.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setServerError(
          data.message || "تعذر إنشاء الحساب، تأكد من البيانات."
        );
        setLoading(false);
        return;
      }

      const userToSave = data.user || {
        fullName: cleanFullName,
        email: cleanEmail,
        token: data.token || "",
      };

      if (data.token) {
        localStorage.setItem("unitrade_token", data.token);
      }
      localStorage.setItem("unitrade_user", JSON.stringify(userToSave));

      setServerSuccess(
        data.message || "تم إنشاء حسابك بنجاح، جاري تحويلك..."
      );
      setLoading(false);
      navigate("/profile");
    } catch (err) {
      // Fallback محلي لحين تشغيل أو توفر الـ backend على المنفذ 5000
      const fallbackUser = {
        fullName: cleanFullName,
        email: cleanEmail,
        token: "",
      };
      localStorage.setItem("unitrade_user", JSON.stringify(fallbackUser));
      setServerSuccess("تم حفظ الحساب محلياً لحين ربط السيرفر، جاري تحويلك...");
      setLoading(false);
      navigate("/profile");
    }
  };

  return (
    <main className="auth-page" dir="rtl">
      <section className="card auth-card">
        <header>
          <h1>أنشئ حسابك في UniTrade</h1>
          <p className="subtitle">
            بيع واشتري الكتب والأجهزة والأدوات مع زملائك الطلاب.
          </p>
        </header>

        {serverSuccess && (
          <div className="success" role="status">
            {serverSuccess}
          </div>
        )}

        {serverError && (
          <div className="field-error" role="alert">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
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

          <Input
            label="كلمة المرور"
            name="password"
            type="password"
            value={values.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={visibleError("password")}
            placeholder="8 أحرف على الأقل ومنها رقم"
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

        <p className="switch">
          عندك حساب بالفعل؟ <a href="/login">تسجيل الدخول</a>
        </p>
      </section>
    </main>
  );
}