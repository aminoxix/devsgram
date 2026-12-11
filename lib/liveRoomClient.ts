// Native implementation: LiveKit's React Native SDK (@livekit/react-native +
// @livekit/react-native-webrtc) layers native WebRTC bindings onto the same
// livekit-client API used by liveRoomClient.web.ts -- registerGlobals() below
// is the only thing that makes that work, and must run before any LiveKit
// usage. Metro picks this file over liveRoomClient.web.ts on iOS/Android
// automatically (platform-extension resolution).
//
// Unlike web, there's no DOM to attach audio elements to: a subscribed remote
// track plays through the device's audio output automatically once the
// native module receives it. AudioSession only configures which audio
// route/session mode the OS uses, not whether subscribed tracks play.
//
// tsc has no notion of the .web.ts split (it type-checks against this plain
// file either way), so both the type and the function signature below must
// mirror liveRoomClient.web.ts's exactly.
import { Room, RoomEvent } from "livekit-client";
import { AudioSession, registerGlobals } from "@livekit/react-native";
import { PermissionsAndroid, Platform } from "react-native";

registerGlobals();

export type LiveRoomConnection = {
  setCanPublish: (canPublish: boolean) => Promise<void>;
  disconnect: () => Promise<void>;
  // speakerIds are LiveKit participant identities, which the backend mints as
  // the user's id (AccessToken identity: userId) -- callers can match them
  // directly against roster entries' id field.
  onActiveSpeakersChanged: (callback: (speakerIds: Set<string>) => void) => () => void;
};

// iOS prompts automatically on first mic use (via NSMicrophoneUsageDescription);
// Android needs this requested explicitly before publishing, and again on a
// later promotion from listener to speaker -- not just once at connect time.
async function ensureMicrophonePermission(): Promise<void> {
  if (Platform.OS !== "android") return;
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
    throw new Error("Microphone permission is required to speak in this live room.");
  }
}

export async function connectToLiveRoom(
  url: string,
  token: string,
  canPublish: boolean,
): Promise<LiveRoomConnection> {
  await AudioSession.startAudioSession();
  const room = new Room();
  try {
    await room.connect(url, token);
    if (canPublish) {
      await ensureMicrophonePermission();
      await room.localParticipant.setMicrophoneEnabled(true);
    }
  } catch (e) {
    await AudioSession.stopAudioSession();
    throw e;
  }

  return {
    // Reapplies the local mic-publish state -- used both at connect time
    // above and later when a promotion/demotion is observed via the roster
    // poll, since a server-side LiveKit permission grant alone doesn't make
    // an already-connected client start/stop publishing on its own.
    setCanPublish: async (next) => {
      if (next) {
        await ensureMicrophonePermission();
      }
      await room.localParticipant.setMicrophoneEnabled(next);
    },
    disconnect: async () => {
      try {
        await room.localParticipant.setMicrophoneEnabled(false);
      } catch {
        // Already disconnecting -- nothing left to unpublish.
      }
      await room.disconnect();
      await AudioSession.stopAudioSession();
    },
    onActiveSpeakersChanged: (callback) => {
      const handler: Parameters<typeof room.on<RoomEvent.ActiveSpeakersChanged>>[1] = (speakers) => {
        callback(new Set(speakers.map((p) => p.identity)));
      };
      room.on(RoomEvent.ActiveSpeakersChanged, handler);
      return () => room.off(RoomEvent.ActiveSpeakersChanged, handler);
    },
  };
}
