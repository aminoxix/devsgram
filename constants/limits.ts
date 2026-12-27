// Input limits the backend enforces (its DTOs), mirrored here so forms stop
// at the limit instead of failing on submit. Keep the two in sync.
export const Limits = {
  passwordMin: 8,
  passwordMax: 128,
  commitTitle: 140,
  commitContent: 20_000,
  commitAttachments: 10,
  message: 2000,
  loopCaption: 500,
  /** Loops and stories. Kept by the app: the server never opens a video. */
  videoSeconds: 30,
  communityName: 60,
  communityDescription: 280,
  challengeCode: 20_000,
  portfolioTitle: 80,
} as const;
