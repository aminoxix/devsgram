import type { PublicUser } from "./user";

export type LiveRoomRole = "HOST" | "SPEAKER" | "LISTENER";

// The one place that defines "which roles can publish audio" on the
// frontend -- mirrors the backend's LiveRoomService.isSpeakerRole, reused by
// every call site that needs this instead of each restating it separately.
export function canPublishRole(role: LiveRoomRole): boolean {
  return role === "HOST" || role === "SPEAKER";
}

export interface PublicLiveRoom {
  id: string;
  communityId: string;
  title: string | null;
  startedAt: string;
  host: Pick<PublicUser, "id" | "username" | "avatarUrl">;
  speakerCount: number;
  listenerCount: number;
  myRole: LiveRoomRole | null;
}

export interface LiveRoomRosterEntry extends Pick<PublicUser, "id" | "username" | "avatarUrl"> {
  role: LiveRoomRole;
  raisedHand: boolean;
}

export interface LiveRoomJoinResult {
  roomId: string;
  token: string;
  url: string;
  role: LiveRoomRole;
}
