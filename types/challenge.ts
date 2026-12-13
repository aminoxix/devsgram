export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export interface TodayChallenge {
  id: string;
  date: string;
  title: string;
  prompt: string;
  language: string;
  difficulty: Difficulty;
  xpReward: number;
  submitted: boolean;
  passed: boolean | null;
  currentStreak: number;
}

export interface LeaderboardEntry {
  id: string;
  username: string | null;
  avatarUrl: string | null;
  xp: number;
  currentStreak: number;
  longestStreak: number;
}
