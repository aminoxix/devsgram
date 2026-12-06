export interface Reel {
  id: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  caption: string | null;
  authorId: string;
  createdAt: string;
  Author: {
    id: string;
    username: string | null;
    avatarUrl: string | null;
  };
  _count: {
    likes: number;
  };
  likedByMe: boolean;
}
