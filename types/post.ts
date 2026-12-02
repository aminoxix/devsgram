export interface Post {
  id: string;
  title: string;
  content: string;
  assets: string[];
  tags?: string[];
  published: boolean;
  createdAt?: string;
  language?: string;
  aiSummary?: string;
  aiTags?: string[];
  authorId?: string;
  Author?: {
    id: string;
    username: string | null;
    avatarUrl: string | null;
  };
  _count?: {
    likes: number;
    comments: number;
  };
  likedByMe?: boolean;
}
