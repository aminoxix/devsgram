export interface PublicUser {
  id: string;
  username: string | null;
  avatarUrl: string | null;
  bio?: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string | null;
  avatarUrl: string | null;
  bio: string | null;
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  createdAt: string;
  updatedAt: string;
}
