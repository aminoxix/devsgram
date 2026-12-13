import type { PublicUser } from "./user";

export interface Reel {
  id: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  caption: string | null;
  authorId: string;
  createdAt: string;
  Author: Pick<PublicUser, "id" | "username" | "avatarUrl" | "verificationTier">;
  _count: {
    likes: number;
  };
  likedByMe: boolean;
}
