import { useEffect } from "react";
import { useEvent, useEventListener } from "expo";
import { useVideoPlayer } from "expo-video";

import { Limits } from "@/constants/limits";

/** A muted player that repeats the part of a video that will be posted. */
export function useClipPlayer(uri: string | null, startS = 0) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.timeUpdateEventInterval = 0.25;
  });

  // Swapping the player's source after creation goes through expo-video's
  // async replaceAsync(), so play() has to wait until the new source is
  // actually ready -- calling it in the same tick as the swap (e.g. from the
  // `setup` callback above, which only runs once at creation) races the swap
  // and gets silently dropped.
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useEffect(() => {
    if (!uri || status !== "readyToPlay") return;
    player.currentTime = startS;
    player.play();
  }, [uri, startS, status, player]);

  useEventListener(player, "timeUpdate", ({ currentTime }) => {
    if (currentTime < startS - 0.5 || currentTime >= startS + Limits.videoSeconds) player.currentTime = startS;
  });

  return player;
}
