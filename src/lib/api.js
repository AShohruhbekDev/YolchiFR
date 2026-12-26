export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "https://yolchibc.onrender.com/").replace(/\/+$/, "");

function normalizeDjangoUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const suffixIndex = path.search(/[?#]/);
  const pathname = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? "" : path.slice(suffixIndex);
  const normalizedPath = `/${pathname.replace(/^\/+|\/+$/g, "")}/`;
  return `${API_BASE_URL}${normalizedPath}${suffix}`;
}

export async function apiRequest(path, options = {}, token) {
  if (typeof token === "string" && token.startsWith("demo-")) {
    return {};
  }

  const headers = new Headers(options.headers || {});

  if (
    options.body &&
    !(typeof FormData !== "undefined" && options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res;
  try {
    res = await fetch(normalizeDjangoUrl(path), {
      ...options,
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError("Server bilan aloqa o'rnatib bo'lmadi.", 0);
    }
    throw error;
  }

  if (res.status === 204) return undefined;

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError(`Server xatosi (${res.status})`, res.status);
    }
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String(data.error)
        : data && typeof data === "object" && "detail" in data
        ? String(data.detail)
        : `So'rov amalga oshmadi (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data;
}