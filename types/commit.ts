import type { PublicUser } from "./user";

export interface Commit {
  id: string;
  title: string;
  content: string;
  assets: string[];
  tags?: string[];
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
  language?: string;
  aiSummary?: string;
  aiTags?: string[];
  authorId?: string;
  Author?: Pick<PublicUser, "id" | "username" | "avatarUrl" | "verificationTier">;
  _count?: {
    likes: number;
    comments: number;
  };
  likedByMe?: boolean;
}
