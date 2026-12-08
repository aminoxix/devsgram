import type { PublicUser } from "./user";

export type StoryMediaType = "IMAGE" | "VIDEO";

export interface Story {
  id: string;
  mediaUrl: string;
  mediaType: StoryMediaType;
  authorId: string;
  createdAt: string;
  viewedByMe: boolean;
}

export interface StoryGroup {
  Author: Pick<PublicUser, "id" | "username" | "avatarUrl" | "verificationTier">;
  viewedByMe: boolean;
  stories: Story[];
}
