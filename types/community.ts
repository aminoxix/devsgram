export type CommunityVisibility = "PUBLIC" | "PRIVATE";
export type CommunityRole = "OWNER" | "MODERATOR" | "MEMBER";

export interface Channel {
  id: string;
  communityId: string;
  name: string;
  createdAt: string;
}

export interface Community {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  visibility: CommunityVisibility;
  createdAt: string;
  updatedAt: string;
  _count: { memberships: number };
}

export interface CommunityDetail extends Community {
  channels: Channel[];
  myRole: CommunityRole | null;
}

export interface CommunityMember {
  id: string;
  username: string | null;
  avatarUrl: string | null;
  role: CommunityRole;
  joinedAt: string;
}
