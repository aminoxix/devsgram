import { Platform } from "react-native";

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

type UploadOptions = {
  /** Gets the part sent so far, from 0 to 1. */
  onProgress?: (sent: number) => void;
  /** Stops the upload. */
  signal?: AbortSignal;
};

// fetch can't report progress, so files go out with XMLHttpRequest. On a phone
// it reads the file itself from { uri }. Not FormData: storage keeps the bytes
// it's sent, so a multipart body would end up inside the file.
async function putFile(
  url: string,
  uri: string,
  mimeType: string,
  { onProgress, signal }: UploadOptions,
): Promise<void> {
  const file = Platform.OS === "web" ? await fetch(uri).then((r) => r.blob()) : ({ uri } as unknown as Blob);
  const failed = (status: number) => new ApiError(status, "Upload failed. Check your connection and try again.");
  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(failed(0));
      return;
    }
    const request = new XMLHttpRequest();
    signal?.addEventListener("abort", () => {
      request.abort();
      reject(failed(0));
    });
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", mimeType);
    request.setRequestHeader("x-ms-blob-type", "BlockBlob");
    // Every upload gets its own name and is never changed, so phones can
    // keep it for good instead of asking for it again.
    request.setRequestHeader("x-ms-blob-cache-control", "public, max-age=31536000, immutable");
    if (onProgress) {
      request.upload.onprogress = ({ loaded, total }) => {
        if (total > 0) onProgress(Math.min(1, loaded / total));
      };
    }
    // A refused upload must not pass for a saved one: the commit or avatar
    // would point at a file that was never written.
    request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : reject(failed(request.status)));
    request.onerror = () => reject(failed(0));
    request.send(file);
  });
}

/** Sends a picked file to storage and returns its permanent address. */
export async function uploadAsset(
  uri: string,
  fileName: string,
  mimeType: string,
  options: UploadOptions = {},
): Promise<string> {
  const uploadUrl = await apiFetch<string>("/asset/upload", {
    method: "POST",
    body: { fileName },
    signal: options.signal,
  });
  await putFile(uploadUrl, uri, mimeType, options);
  // The query string is a short-lived permission to write; the file's public
  // address is the part before it.
  return uploadUrl.split("?")[0];
}
