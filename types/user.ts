export type VerificationTier = "NONE" | "VERIFIED" | "PORTFOLIO";

export interface PublicUser {
  id: string;
  username: string | null;
  avatarUrl: string | null;
  bio?: string | null;
  verificationTier: VerificationTier;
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
  verificationTier: VerificationTier;
  createdAt: string;
  updatedAt: string;
}
