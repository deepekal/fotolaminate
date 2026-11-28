import type { CategoryRecord } from "@/lib/categories";
export type { CategoryRecord } from "@/lib/categories";
import type { EnquiryRecord } from "@/lib/enquiries";
export type { EnquiryRecord } from "@/lib/enquiries";

export type BlogPostRecord = {
  id: string;
  title: string;
  slug: string;
  meta_title: string | null;
  meta_description: string | null;
  tags: string[];
  keywords: string[];
  schemas: unknown[];
  cover_image_url: string | null;
  og_image_url: string | null;
  content: string;
  faqs?: Array<{ q: string; a: string }>;
  published: boolean;
  created_at: string;
  updated_at: string;
  excerpt?: string;
};

export type ProductRecord = {
  id: string;
  name: string;
  slug: string;
  category: string | null;
  summary: string | null;
  description: string;
  features: string[];
  specs: unknown;
  meta_title: string | null;
  meta_description: string | null;
  keywords: string[];
  cover_image_url: string | null;
  og_image_url: string | null;
  gallery_image_urls: string[];
  faqs?: Array<{ q: string; a: string }>;
  video_url: string | null;
  product_code?: string | null;
  size?: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
};

import type { PageContent } from "@/lib/page-types";

export type UploadedImage = { name: string; url: string; size: number; width?: number; height?: number; createdAt: string };

const ADMIN_TOKEN_STORAGE_KEY = "admin_token";

const API_BASE_URL = (() => {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (typeof raw !== "string") return "";
  return raw.trim().replace(/\/+$/, "");
})();

function buildApiUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL}${path}`;
}

function getAdminToken(): string | null {
  try {
    const value = window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    return value?.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

/** Error thrown by apiFetch for non-2xx responses; carries the HTTP status and parsed JSON body (if any). */
export class ApiError extends Error {
  status: number;
  body: Record<string, unknown> | null;
  constructor(message: string, status: number, body: Record<string, unknown> | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const adminToken = getAdminToken();

  const res = await fetch(buildApiUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text();

  if (!res.ok) {
    let message = text || `Request failed: ${res.status}`;

    const looksLikeHtml = /text\/html/i.test(contentType) || /^\s*</.test(text);
    if (looksLikeHtml) {
      message = `Request failed: ${res.status} (received HTML instead of JSON). Check your API deployment and/or set NEXT_PUBLIC_API_BASE_URL.`;
      throw new ApiError(message, res.status, null);
    }

    let body: Record<string, unknown> | null = null;
    if (text) {
      try {
        const parsed: unknown = JSON.parse(text);
        if (typeof parsed === "object" && parsed !== null) {
          body = parsed as Record<string, unknown>;
          if (typeof body.error === "string") message = body.error;
        }
      } catch {
        // ignore JSON parsing errors
      }
    }

    throw new ApiError(message, res.status, body);
  }

  if (!text) {
    // No JSON to parse; keep behavior explicit.
    throw new Error("Unexpected empty response from API");
  }

  const looksLikeHtml = /text\/html/i.test(contentType) || /^\s*</.test(text);
  if (looksLikeHtml) {
    throw new Error(
      "Unexpected response (received HTML instead of JSON). Check your API deployment and/or set NEXT_PUBLIC_API_BASE_URL."
    );
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      "Unexpected response (invalid JSON). Check your API deployment and/or set NEXT_PUBLIC_API_BASE_URL.",
    );
  }
}

export const api = {
  auth: {
    login: (username: string, password: string) =>
      apiFetch<{ token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      }),
  },
  blogs: {
    list: () => apiFetch<BlogPostRecord[]>("/api/blogs"),
    getBySlug: (slug: string) => apiFetch<BlogPostRecord>(`/api/blogs/slug/${encodeURIComponent(slug)}`),
    create: (payload: Partial<BlogPostRecord>) =>
      apiFetch<BlogPostRecord>("/api/blogs", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<BlogPostRecord>) =>
      apiFetch<BlogPostRecord>(`/api/blogs/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) }),
    remove: (id: string) => apiFetch<{ ok: true }>(`/api/blogs/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  products: {
    list: () => apiFetch<ProductRecord[]>("/api/products"),
    getBySlug: (slug: string) => apiFetch<ProductRecord>(`/api/products/slug/${encodeURIComponent(slug)}`),
    create: (payload: Partial<ProductRecord>) =>
      apiFetch<ProductRecord>("/api/products", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: Partial<ProductRecord>) =>
      apiFetch<ProductRecord>(`/api/products/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) }),
    remove: (id: string) => apiFetch<{ ok: true }>(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  categories: {
    list: () => apiFetch<CategoryRecord[]>("/api/categories"),
    create: (payload: { name: string; description?: string; sort_order?: number }) =>
      apiFetch<CategoryRecord>("/api/categories", { method: "POST", body: JSON.stringify(payload) }),
    update: (id: string, payload: { name?: string; description?: string; sort_order?: number }) =>
      apiFetch<CategoryRecord>(`/api/categories/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(payload) }),
    remove: (id: string, moveTo?: string) =>
      apiFetch<{ ok: true; moved: number }>(
        `/api/categories/${encodeURIComponent(id)}${moveTo ? `?moveTo=${encodeURIComponent(moveTo)}` : ""}`,
        { method: "DELETE" },
      ),
  },
  enquiries: {
    list: () => apiFetch<EnquiryRecord[]>("/api/enquiries"),
    setRead: (id: string, is_read: boolean) =>
      apiFetch<EnquiryRecord>(`/api/enquiries/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ is_read }) }),
    remove: (id: string) => apiFetch<{ ok: true }>(`/api/enquiries/${encodeURIComponent(id)}`, { method: "DELETE" }),
    resend: (id: string) => apiFetch<EnquiryRecord>(`/api/enquiries/${encodeURIComponent(id)}/resend`, { method: "POST" }),
  },
  pages: {
    list: () => apiFetch<PageContent[]>("/api/pages"),
    update: (pageId: string, payload: Partial<PageContent>) =>
      apiFetch<PageContent>(`/api/pages/${encodeURIComponent(pageId)}`, { method: "PUT", body: JSON.stringify(payload) }),
  },
  uploads: {
    upload: async (file: File) => {
      const adminToken = getAdminToken();
      const form = new FormData();
      form.append("image", file);

      const res = await fetch(buildApiUrl("/api/uploads"), {
        method: "POST",
        body: form,
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
      });
      if (!res.ok) {
        const text = await res.text();
        let message = text || `Upload failed (${res.status})`;
        try {
          message = (JSON.parse(text) as { error?: string }).error ?? message;
        } catch {
          // keep raw text
        }
        throw new Error(message);
      }
      return (await res.json()) as UploadedImage;
    },
    list: () => apiFetch<UploadedImage[]>("/api/uploads"),
    remove: (name: string) => apiFetch<{ ok: true }>(`/api/uploads/${encodeURIComponent(name)}`, { method: "DELETE" }),
  },
};
