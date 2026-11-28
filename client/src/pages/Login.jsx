import React, { useState } from "react";
import "./Login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [success, setSuccess] = useState("");

  function handlePreventDefault(e) {
    e.preventDefault();
  }

  function handleSubmit(e) {
    e.preventDefault();
    setEmailError("");
    setPasswordError("");
    setSuccess("");

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setEmailError("Please enter your email or username.");
      return;
    }

    if (trimmedEmail.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setPasswordError("Please enter your password.");
      return;
    }

    if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters long.");
      return;
    }

    if (keepLoggedIn) {
      localStorage.setItem("unitrade_keep_logged_in", "true");
    }

    setSuccess("Details verified successfully!");
    console.log("Login submitted:", {
      email: trimmedEmail,
      password,
      keepLoggedIn,
    });
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h2 className="login-title">Log in</h2>
        <p className="login-subtitle">
          Need a UniTrade account? <a href="/register">Create an account</a>
        </p>

        {success && <p className="login-success">{success}</p>}

        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="form-group">
            <label htmlFor="email">Username or Email</label>
            <input
              id="email"
              type="text"
              placeholder="Enter your email or username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {emailError && <span className="field-error">{emailError}</span>}
          </div>

          <div className="form-group">
            <div className="password-header">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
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
            <label htmlFor="keepLoggedIn">Keep me logged in</label>
          </div>

          <button type="submit" className="login-btn">
            Log in
          </button>

          <div className="login-links">
            <a href="#forgot-user" onClick={handlePreventDefault}>
              Forgot username?
            </a>
            <a href="#forgot-pass" onClick={handlePreventDefault}>
              Forgot password?
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
