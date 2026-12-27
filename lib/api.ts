import * as secureStorage from "./secureStorage";

const TOKEN_KEY = "devsgram_token";
const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_ENDPOINT;

export async function getToken(): Promise<string | null> {
  return secureStorage.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await secureStorage.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await secureStorage.deleteItemAsync(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Shared fallback for every screen's catch block, so ApiError formatting
// (and any future i18n/sanitizing) only has to change in one place.
export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
};

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { auth = true, body, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string> | undefined),
  };

  if (auth) {
    const token = await getToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Some endpoints (e.g. commit create/update/delete, asset upload) return a
  // bare string instead of JSON -- Nest sends those as plain text, so they
  // don't parse as JSON. Fall back to the raw text rather than throwing.
  const text = await response.text();
  let data: unknown;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    if (data && typeof data === "object" && "message" in data) {
      const raw = (data as { message: unknown }).message;
      // Validation can return several messages; the first is the one to fix.
      message = Array.isArray(raw) ? String(raw[0] ?? message) : String(raw);
    } else if (typeof data === "string" && data) {
      message = data;
    }
    throw new ApiError(response.status, message);
  }

  return data as T;
}

// Uploads a locally-picked file (image/video/pdf/audio) to the write-SAS URL
// `/asset/upload` hands back, then returns its permanent, token-stripped
// address. `fetch(uri).then(r => r.blob())` reads a local file://, content://,
// or ph:// URI into a real Blob on native exactly the way it does for a
// remote URL on web (RN's XHR sets responseType: 'blob' either way) -- so one
// code path covers both platforms. Wrapping the file in FormData instead
// (RN's own native module encodes that as genuine multipart/form-data, with
// boundaries, around the file bytes) would corrupt the upload here: Azure's
// raw blob PUT has no multipart parser, and the FormData encoding is sent
// under the `Content-Type` header this still sets to the file's own mime
// type, not `multipart/form-data`, so Azure would store the boundary-wrapped
// bytes verbatim as the blob's content.
export async function uploadAsset(uri: string, fileName: string, mimeType: string): Promise<string> {
  const blob = await fetch(uri).then((r) => r.blob());
  const uploadUrl = await apiFetch<string>("/asset/upload", {
    method: "POST",
    body: { fileName },
  });
  const upload = await fetch(uploadUrl, {
    method: "PUT",
    body: blob,
    headers: {
      "Content-Type": mimeType,
      "x-ms-blob-type": "BlockBlob",
      // Every upload gets its own name and is never changed, so phones can
      // keep it for good instead of asking for it again.
      "x-ms-blob-cache-control": "public, max-age=31536000, immutable",
    },
  });
  // Without this, a rejected PUT (expired token, storage outage) still hands
  // back a URL, and the commit/avatar ends up pointing at a blob that was
  // never written.
  if (!upload.ok) {
    throw new ApiError(upload.status, "Upload failed. Check your connection and try again.");
  }
  // uploadUrl carries a short-lived write SAS token in its query string; the
  // blob's permanent, publicly-readable address is the URL without it.
  return uploadUrl.split("?")[0];
}
