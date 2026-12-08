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
  Author: {
    id: string;
    username: string | null;
    avatarUrl: string | null;
  };
  viewedByMe: boolean;
  stories: Story[];
}
