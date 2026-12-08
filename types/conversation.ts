import type { PublicUser } from "./user";

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender?: PublicUser;
}

export interface ConversationParticipant {
  id: string;
  conversationId: string;
  userId: string;
  joinedAt: string;
  user: PublicUser;
}

export interface Conversation {
  id: string;
  createdAt: string;
  participants: ConversationParticipant[];
  /** Only present on the list endpoint: the single most recent message. */
  messages?: Message[];
}
