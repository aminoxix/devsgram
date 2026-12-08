import type { Conversation } from "@/types/conversation";

export function getOtherParticipants(conversation: Conversation, currentUserId: string) {
  return conversation.participants.filter((p) => p.userId !== currentUserId);
}

export function getConversationTitle(conversation: Conversation, currentUserId: string): string {
  const others = getOtherParticipants(conversation, currentUserId);
  if (others.length === 0) return "Unknown";
  return others.map((p) => `@${p.user.username ?? "unnamed"}`).join(", ");
}
