import React, { useState } from "react";
import "./Login.css";

const API_AUTH = "http://localhost:5000/api/auth";

function readLocalUsers() {
  try {
    const raw = localStorage.getItem("unitrade_users");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users) {
  localStorage.setItem("unitrade_users", JSON.stringify(users));
}

function findUserLocally(identifier) {
  const q = identifier.trim().toLowerCase();
  const users = readLocalUsers();
  const matched = users.find(
    (u) =>
      (u.email && u.email.toLowerCase() === q) ||
      (u.username && u.username.toLowerCase() === q) ||
      (u.fullName && u.fullName.toLowerCase() === q)
  );
  if (matched) return { user: matched, index: users.indexOf(matched), users };

  try {
    const current = JSON.parse(localStorage.getItem("unitrade_user") || "null");
    if (
      current &&
      ((current.email && current.email.toLowerCase() === q) ||
        (current.username && current.username.toLowerCase() === q) ||
        (current.fullName && current.fullName.toLowerCase() === q))
    ) {
      return { user: current, index: -1, users };
    }
  } catch {
    // ignore invalid json
  }

  return null;
}

function generateSixDigitCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot Password Modal State
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState("request"); // "request" | "verify"
  const [recoveryInput, setRecoveryInput] = useState("");
  const [sentCode, setSentCode] = useState("");
  const [enteredCode, setEnteredCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoveryMsg, setRecoveryMsg] = useState("");
  const [recoveryErr, setRecoveryErr] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  function openResetModal(e) {
    e.preventDefault();
    setResetOpen(true);
    setResetStep("request");
    setRecoveryInput(email.trim());
    setSentCode("");
    setEnteredCode("");
    setNewPassword("");
    setRecoveryMsg("");
    setRecoveryErr("");
  }

  function closeResetModal() {
    setResetOpen(false);
    setRecoveryMsg("");
    setRecoveryErr("");
  }

  async function handleSendCode(e) {
    e.preventDefault();
    setRecoveryMsg("");
    setRecoveryErr("");

    const identifier = recoveryInput.trim();
    if (!identifier) {
      setRecoveryErr("من فضلك أدخل البريد الإلكتروني أو اسم المستخدم المسجل.");
      return;
    }

    setRecoveryLoading(true);
    const localMatch = findUserLocally(identifier);

    try {
      const res = await fetch(`${API_AUTH}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier })
      });
      const data = await res.json();

      if (res.ok) {
        const code = data.code || generateSixDigitCode();
        setSentCode(code);
        setResetStep("verify");
        setRecoveryMsg(
          data.message || `تم إرسال رمز التحقق. الرمز التجريبي: ${code}`
        );
        setRecoveryLoading(false);
        return;
      }

      if (localMatch) {
        const code = generateSixDigitCode();
        setSentCode(code);
        setResetStep("verify");
        setRecoveryMsg(
          `رمز التحقق التجريبي: ${code} — أدخله بالأسفل لتعيين كلمة مرور جديدة.`
        );
      } else {
        setRecoveryErr(data.message || "الحساب غير موجود.");
      }
      setRecoveryLoading(false);
    } catch {
      if (localMatch) {
        const code = generateSixDigitCode();
        setSentCode(code);
        setResetStep("verify");
        setRecoveryMsg(
          `رمز التحقق التجريبي: ${code} — أدخله بالأسفل لتعيين كلمة مرور جديدة.`
        );
      } else {
        setRecoveryErr("لم يتم العثور على حساب مطابق.");
      }
      setRecoveryLoading(false);
    }
  }

  async function handleConfirmReset(e) {
    e.preventDefault();
    setRecoveryMsg("");
    setRecoveryErr("");

    const identifier = recoveryInput.trim();
    const code = enteredCode.trim();

    if (!code) {
      setRecoveryErr("من فضلك أدخل رمز التحقق المكون من 6 أرقام.");
      return;
    }

    if (code !== sentCode) {
      setRecoveryErr("رمز التحقق غير صحيح. راجع الرمز وحاول مرة أخرى.");
      return;
    }

    if (newPassword.length < 6) {
      setRecoveryErr("يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.");
      return;
    }

    setRecoveryLoading(true);

    try {
      const res = await fetch(`${API_AUTH}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: identifier,
          code,
          newPassword
        })
      });
      const data = await res.json();
      if (res.ok) {
        setRecoveryMsg(data.message || "تم تحديث كلمة المرور بنجاح.");
        setEmail(identifier);
        setPassword(newPassword);
        setRecoveryLoading(false);
        return;
      }
    } catch {
      // Fall back to localStorage update when backend is offline
    }

    const found = findUserLocally(identifier);
    if (!found) {
      setRecoveryErr("الحساب غير موجود.");
      setRecoveryLoading(false);
      return;
    }

    const { user, index, users } = found;
    const updatedUser = { ...user, password: newPassword };
    if (index >= 0) {
      users[index] = updatedUser;
      writeLocalUsers(users);
    } else {
      writeLocalUsers([...users, updatedUser]);
    }

    try {
      const activeUser = JSON.parse(
        localStorage.getItem("unitrade_user") || "null"
      );
      if (
        activeUser &&
        ((activeUser.email &&
          user.email &&
          activeUser.email.toLowerCase() === user.email.toLowerCase()) ||
          (activeUser.username &&
            user.username &&
            activeUser.username.toLowerCase() === user.username.toLowerCase()))
      ) {
        localStorage.setItem(
          "unitrade_user",
          JSON.stringify({ ...activeUser, password: newPassword })
        );
      }
    } catch {
      // ignore
    }

    setRecoveryMsg(
      "تم التحقق بنجاح! تم تحديث كلمة المرور، يمكنك تسجيل الدخول الآن."
    );
    setEmail(user.username || user.email || identifier);
    setPassword(newPassword);
    setRecoveryLoading(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setEmailError("");
    setPasswordError("");
    setSuccess("");

    const trimmedEmail = email.trim();
    let hasError = false;

    if (!trimmedEmail) {
      setEmailError("من فضلك أدخل البريد الإلكتروني أو اسم المستخدم.");
      hasError = true;
    } else if (trimmedEmail.includes("@")) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setEmailError("من فضلك أدخل بريدًا إلكترونيًا صحيحًا.");
        hasError = true;
      }
    } else if (!/^[a-zA-Z0-9._\s]{3,30}$/.test(trimmedEmail)) {
      setEmailError(
        "يجب أن يتكون اسم المستخدم من 3 إلى 30 حرفًا أو رقمًا بالإنجليزية أو نقطة أو شرطة سفلية."
      );
      hasError = true;
    }

    if (!password) {
      setPasswordError("من فضلك أدخل كلمة المرور.");
      hasError = true;
    } else if (password.length < 6) {
      setPasswordError("يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.");
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);

    try {
      const response = await fetch(`${API_AUTH}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: trimmedEmail,
          password
        })
      });

      const data = await response.json();
      if (!response.ok) {
        setPasswordError(
          data.message || "البريد الإلكتروني أو كلمة المرور غير صحيحة."
        );
        setLoading(false);
        return;
      }

      localStorage.setItem(
        "unitrade_user",
        JSON.stringify(data.user || data)
      );

      if (keepLoggedIn) {
        localStorage.setItem("unitrade_keep_logged_in", "true");
      } else {
        localStorage.removeItem("unitrade_keep_logged_in");
      }

      setSuccess(data.message || "تم تسجيل الدخول بنجاح!");
      setLoading(false);
      setTimeout(() => {
        window.location.href = "/profile";
      }, 800);
    } catch {
      const found = findUserLocally(trimmedEmail);
      if (found && (!found.user.password || found.user.password === password)) {
        const sessionUser = {
          ...found.user,
          username: found.user.username || found.user.fullName || trimmedEmail
        };
        localStorage.setItem("unitrade_user", JSON.stringify(sessionUser));
        if (keepLoggedIn) {
          localStorage.setItem("unitrade_keep_logged_in", "true");
        }
        setSuccess("تم تسجيل الدخول بنجاح (جلسة محلية).");
        setLoading(false);
        setTimeout(() => {
          window.location.href = "/profile";
        }, 800);
        return;
      }

      setPasswordError(
        "السيرفر على المنفذ 5000 غير متصل، ولم يتم العثور على بيانات مطابقة محليًا."
      );
      setLoading(false);
    }
  }

  return (
    <div className="login-page" dir="rtl">
      <div className="login-card">
        <h2 className="login-title">تسجيل الدخول</h2>
        <p className="login-subtitle">
          ليس لديك حساب في UniTrade؟ <a href="/register">إنشاء حساب جديد</a>
        </p>

        {success && <p className="login-success">{success}</p>}

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="form-group">
            <label htmlFor="email">اسم المستخدم أو البريد الإلكتروني</label>
            <input
              id="email"
              type="text"
              placeholder="أدخل بريدك الإلكتروني أو اسم المستخدم"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {emailError && <span className="field-error">{emailError}</span>}
          </div>

          <div className="form-group">
            <div className="password-header">
              <label htmlFor="password">كلمة المرور</label>
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "إخفاء" : "إظهار"}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="أدخل كلمة المرور"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {passwordError && (
              <span className="field-error">{passwordError}</span>
            )}
          </div>

          <div className="checkbox-group">
            <input
              id="keepLoggedIn"
              type="checkbox"
              checked={keepLoggedIn}
              onChange={(e) => setKeepLoggedIn(e.target.checked)}
            />
            <label htmlFor="keepLoggedIn">إبقاء تسجيل الدخول</label>
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
          </button>

          <div className="login-links">
            <a href="#forgot-pass" onClick={openResetModal}>
              نسيت كلمة المرور؟
            </a>
          </div>
        </form>
      </div>

      {resetOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000
          }}
          onClick={closeResetModal}
        >
          <div
            className="login-card"
            style={{ maxWidth: "400px", width: "100%", margin: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px"
              }}
            >
              <h3 style={{ margin: 0 }}>إعادة تعيين كلمة المرور</h3>
              <button
                type="button"
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "1.2rem",
                  cursor: "pointer"
                }}
                onClick={closeResetModal}
              >
                ✕
              </button>
            </div>

            {recoveryMsg && <p className="login-success">{recoveryMsg}</p>}
            {recoveryErr && <p className="field-error">{recoveryErr}</p>}

            {resetStep === "request" ? (
              <form onSubmit={handleSendCode} className="login-form">
                <div className="form-group">
                  <label>البريد الإلكتروني أو اسم المستخدم المسجل</label>
                  <input
                    type="text"
                    value={recoveryInput}
                    onChange={(e) => setRecoveryInput(e.target.value)}
                    placeholder="أدخل بريدك الإلكتروني أو اسم المستخدم"
                  />
                </div>
                <button
                  type="submit"
                  className="login-btn"
                  disabled={recoveryLoading}
                >
                  {recoveryLoading ? "جاري إرسال الرمز..." : "إرسال رمز التحقق"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="login-form">
                <div className="form-group">
                  <label>رمز التحقق (6 أرقام)</label>
                  <input
                    type="text"
                    value={enteredCode}
                    onChange={(e) => setEnteredCode(e.target.value)}
                    placeholder="أدخل الرمز المكون من 6 أرقام"
                  />
                </div>
                <div className="form-group">
                  <label>كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="أدخل كلمة مرور جديدة (6 أحرف على الأقل)"
                  />
                </div>
                <button
                  type="submit"
                  className="login-btn"
                  disabled={recoveryLoading}
                >
                  {recoveryLoading
                    ? "جاري التحديث..."
                    : "تأكيد وتحديث كلمة المرور"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}