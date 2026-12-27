import { ApiError, apiFetch, clearToken, getToken } from "@/lib/api";
import type { AuthUser } from "@/types/user";

const FIRST_RETRY_MS = 2000;
const MAX_RETRY_MS = 15000;

/**
 * The signed-in user for the saved token, or null when there isn't one.
 *
 * Only a 401 means the session is over. Anything else (no connection, a busy
 * or sleeping server) says nothing about it, so the token is kept and the
 * request is tried again, up to `attempts` times before the error is thrown.
 */
export async function loadSession(attempts: number): Promise<AuthUser | null> {
  if (!(await getToken())) return null;

  for (let attempt = 1; ; attempt++) {
    try {
      return await apiFetch<AuthUser>("/auth/me");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await clearToken();
        return null;
      }
      if (attempt >= attempts) throw e;
    }
    const delay = Math.min(FIRST_RETRY_MS * 2 ** (attempt - 1), MAX_RETRY_MS);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
