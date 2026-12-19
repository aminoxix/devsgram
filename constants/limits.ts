// Input limits the backend enforces (its DTOs), mirrored here so forms stop
// at the limit instead of failing on submit. Keep the two in sync.
export const Limits = {
  passwordMin: 8,
  passwordMax: 128,
  postTitle: 140,
  postContent: 20_000,
  postAttachments: 10,
  message: 2000,
  reelCaption: 500,
  communityName: 60,
  communityDescription: 280,
  challengeCode: 20_000,
  portfolioTitle: 80,
} as const;
