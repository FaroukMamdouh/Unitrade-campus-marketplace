// يضيف التوكين تلقائيًا لكل طلب موجّه للسيرفر، من غير ما نعدّل كل صفحة.
// وكمان بيحوّل رابط localhost:5000 لرابط السيرفر الحقيقي لما يترفع الموقع
// (حطي REACT_APP_API_URL على الـhosting، مثال: https://xxx.onrender.com/api)
import { STORAGE_KEYS } from "./unitradeSync";

const LOCAL_API = "http://localhost:5000/api";
const API_BASE = process.env.REACT_APP_API_URL || LOCAL_API;

// طلبات الدخول والتسجيل مش بتحتاج توكين، ومينفعش نحوّل المستخدم لو رجعت 401
const PUBLIC_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
];

if (typeof window !== "undefined" && !window.__utFetchPatched) {
  window.__utFetchPatched = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    if (typeof input !== "string") {
      return originalFetch(input, init);
    }

    let url = input;
    if (url.startsWith(LOCAL_API) && API_BASE !== LOCAL_API) {
      url = API_BASE + url.slice(LOCAL_API.length);
    }

    if (!url.startsWith(API_BASE)) {
      return originalFetch(input, init);
    }

    const isPublic = PUBLIC_PATHS.some((p) => url.startsWith(API_BASE + p));
    const headers = new Headers(init.headers || {});
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token && !isPublic && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const res = await originalFetch(url, { ...init, headers });

    if (res.status === 401 && !isPublic) {
      localStorage.removeItem(STORAGE_KEYS.USER);
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return res;
  };
}