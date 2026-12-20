// Mirrors the backend's src/common/username.ts -- keep the two in sync.
// 3-30 letters, numbers, underscores and periods; no leading, trailing or
// doubled period. Usernames are stored lowercase.
export const USERNAME_MAX_LENGTH = 30;

const USERNAME_PATTERN = /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9_.]{3,30}$/;
const DISALLOWED_CHARACTER = /[^a-z0-9_.]/;

export const USERNAME_RULE = "3–30 characters: letters, numbers, _ and . (not at the start or end)";

// Lowercases only: trimming on every keystroke would silently eat a space
// typed mid-name ("ada builds" -> "adabuilds"); a space shows the rule
// instead.
export function normalizeUsernameInput(text: string): string {
  return text.toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

// Worth flagging mid-typing (a space, an emoji) rather than only once the
// field is left, since no amount of further typing will fix it.
export function hasDisallowedCharacter(username: string): boolean {
  return DISALLOWED_CHARACTER.test(username);
}
