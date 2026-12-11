// Native fallback: Expo Go has none of the native modules every WebRTC SDK
// (LiveKit's React Native SDK included) needs, and this project has stayed
// on plain Expo Go throughout (no expo-dev-client, no eas.json) -- so Live
// Rooms are web-only for now. Metro picks this file over liveRoomClient.web.ts
// on iOS/Android automatically (platform-extension resolution); the caller
// (app/live-room/[roomId].tsx) checks Platform.OS itself and shows a
// "web for now" message instead of calling this on native.
//
// tsc has no notion of the .web.ts split (it type-checks against this plain
// file either way), so both the type and the function signature below must
// mirror liveRoomClient.web.ts's exactly, even though this implementation
// never actually produces a value -- it always throws.
export type LiveRoomConnection = {
  setCanPublish: (canPublish: boolean) => Promise<void>;
  disconnect: () => Promise<void>;
};

export async function connectToLiveRoom(
  _url: string,
  _token: string,
  _canPublish: boolean,
): Promise<LiveRoomConnection> {
  throw new Error("Live Rooms are only available on web for now");
}
