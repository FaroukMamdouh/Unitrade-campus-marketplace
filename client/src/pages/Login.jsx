// src/utils/unitradeSync.js
import "../pages/Login.css";

const SESSION_STORAGE_KEY = "unitrade_session";

export function saveAuthSession(sessionData = {}, rememberMe = true) {
  try {
    const storage = rememberMe ? window.localStorage : window.sessionStorage;
    const payload = {
      token: sessionData.token || "",
      user: sessionData.user || sessionData,
      savedAt: Date.now(),
    };
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    return payload;
  } catch (error) {
    console.error("Failed to save auth session:", error);
    return null;
  }
}

export function getAuthSession() {
  try {
    const raw =
      window.sessionStorage.getItem(SESSION_STORAGE_KEY) ||
      window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error("Failed to read auth session:", error);
    return null;
  }
}

export function clearAuthSession() {
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear auth session:", error);
  }
}

const unitradeSync = {
  saveAuthSession,
  getAuthSession,
  clearAuthSession,
};

export default unitradeSync;