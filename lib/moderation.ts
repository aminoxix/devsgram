import { useSyncExternalStore } from "react";

import { apiFetch } from "@/lib/api";

export type ReportTargetType = "COMMIT" | "LOOP" | "STORY" | "COMMENT" | "MESSAGE" | "USER";

export type ReportReason =
  | "SPAM"
  | "HARASSMENT"
  | "HATE"
  | "SEXUAL_CONTENT"
  | "VIOLENCE"
  | "SELF_HARM"
  | "INTELLECTUAL_PROPERTY"
  | "OTHER";

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "SPAM", label: "Spam or scam" },
  { value: "HARASSMENT", label: "Harassment or bullying" },
  { value: "HATE", label: "Hate speech or symbols" },
  { value: "SEXUAL_CONTENT", label: "Nudity or sexual content" },
  { value: "VIOLENCE", label: "Violence or threats" },
  { value: "SELF_HARM", label: "Self-harm or suicide" },
  { value: "INTELLECTUAL_PROPERTY", label: "Stolen code or other IP" },
  { value: "OTHER", label: "Something else" },
];

export const TARGET_NOUNS: Record<ReportTargetType, string> = {
  COMMIT: "commit",
  LOOP: "loop",
  STORY: "story",
  COMMENT: "comment",
  MESSAGE: "message",
  USER: "account",
};

export type BlockedUser = {
  id: string;
  username: string | null;
  avatarUrl: string | null;
  blockedAt: string;
};

export function reportContent(targetType: ReportTargetType, targetId: string, reason: ReportReason) {
  return apiFetch<{ reported: true }>("/report", {
    method: "POST",
    body: { targetType, targetId, reason },
  });
}

export function fetchBlockedUsers() {
  return apiFetch<BlockedUser[]>("/block");
}

export async function blockUser(user: { id: string; username: string }) {
  await apiFetch(`/block/${encodeURIComponent(user.username)}`, { method: "POST" });
  setBlocked(user.id, true);
}

export async function unblockUser(user: { id: string; username: string }) {
  await apiFetch(`/block/${encodeURIComponent(user.username)}`, { method: "DELETE" });
  setBlocked(user.id, false);
}

// Users blocked during this session. The server already filters blocked
// users out of every list, but lists on screen were fetched before the
// block: cards check this so everything from that person disappears at
// once instead of on each list's next refetch.
const blockedThisSession = new Set<string>();
const listeners = new Set<() => void>();

function setBlocked(userId: string, blocked: boolean) {
  if (blocked) blockedThisSession.add(userId);
  else blockedThisSession.delete(userId);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIsBlocked(userId: string | null | undefined): boolean {
  return useSyncExternalStore(subscribe, () => (userId ? blockedThisSession.has(userId) : false));
}

/** Called on logout so one account's blocks never hide content for the next. */
export function clearSessionBlocks() {
  blockedThisSession.clear();
  listeners.forEach((listener) => listener());
}
