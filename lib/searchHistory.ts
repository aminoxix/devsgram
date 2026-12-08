import { getItemAsync, setItemAsync, deleteItemAsync } from "./secureStorage";

const STORAGE_KEY = "devsgram_recent_searches";
const MAX_ENTRIES = 10;

// Device-local only (not per-account, not synced) -- just enough for the
// "recent searches" list Instagram-style search shows before you type.
export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await getItemAsync(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(term: string): Promise<string[]> {
  const trimmed = term.trim();
  if (!trimmed) return getRecentSearches();
  const existing = await getRecentSearches();
  // Case-insensitive de-dupe, most-recent-first, capped so this never grows
  // into something worth paginating.
  const next = [
    trimmed,
    ...existing.filter((s) => s.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_ENTRIES);
  try {
    await setItemAsync(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // SecureStore (iOS Keychain) rejects a value over its small size
    // ceiling -- unlikely for 10 short strings, but if it ever throws,
    // degrade to "this session's search doesn't persist" rather than
    // surfacing an unhandled rejection to the caller.
  }
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  await deleteItemAsync(STORAGE_KEY);
}
