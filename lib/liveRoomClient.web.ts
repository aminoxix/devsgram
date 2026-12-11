import { Room, RoomEvent, Track } from "livekit-client";

export type LiveRoomConnection = {
  setCanPublish: (canPublish: boolean) => Promise<void>;
  disconnect: () => Promise<void>;
  // speakerIds are LiveKit participant identities, which the backend mints as
  // the user's id (AccessToken identity: userId) -- callers can match them
  // directly against roster entries' id field.
  onActiveSpeakersChanged: (callback: (speakerIds: Set<string>) => void) => () => void;
};

// Audio-only: every subscribed remote track is attached to a hidden <audio>
// element appended to the page body (livekit-client's own recommended
// pattern for non-React consumers) and detached/removed the moment its
// track unsubscribes, so nothing lingers once a speaker stops or leaves.
export async function connectToLiveRoom(
  url: string,
  token: string,
  canPublish: boolean,
): Promise<LiveRoomConnection> {
  const room = new Room();
  // Tracked separately from the DOM (rather than relying on every
  // TrackUnsubscribed firing) so disconnect() can force-remove any element
  // still attached if the connection tears down abruptly instead of
  // unsubscribing each track cleanly first.
  const attachedElements = new Set<HTMLMediaElement>();

  const onTrackSubscribed: Parameters<typeof room.on<RoomEvent.TrackSubscribed>>[1] = (track) => {
    if (track.kind === Track.Kind.Audio) {
      const el = track.attach();
      el.style.display = "none";
      document.body.appendChild(el);
      attachedElements.add(el);
    }
  };
  const onTrackUnsubscribed: Parameters<typeof room.on<RoomEvent.TrackUnsubscribed>>[1] = (track) => {
    track.detach().forEach((el) => {
      el.remove();
      attachedElements.delete(el);
    });
  };
  room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
  room.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);

  await room.connect(url, token);
  if (canPublish) {
    await room.localParticipant.setMicrophoneEnabled(true);
  }

  return {
    // Reapplies the local mic-publish state -- used both at connect time
    // above and later when a promotion/demotion is observed via the roster
    // poll, since a server-side LiveKit permission grant alone doesn't make
    // an already-connected client start/stop publishing on its own.
    setCanPublish: async (next) => {
      await room.localParticipant.setMicrophoneEnabled(next);
    },
    disconnect: async () => {
      try {
        await room.localParticipant.setMicrophoneEnabled(false);
      } catch {
        // Already disconnecting -- nothing left to unpublish.
      }
      room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
      room.off(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
      await room.disconnect();
      attachedElements.forEach((el) => el.remove());
      attachedElements.clear();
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
