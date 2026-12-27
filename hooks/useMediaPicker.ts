import { useState } from "react";
import * as ImagePicker from "expo-image-picker";

import { useCloseSignal } from "@/hooks/useCloseSignal";
import { VIDEO_PICKER_OPTIONS } from "@/lib/media";

type Options = {
  mediaTypes: ImagePicker.MediaType[];
  /** "loop" or "story", for the messages. */
  what: string;
  onPicked: (asset: ImagePicker.ImagePickerAsset) => void;
  onError: (message: string) => void;
};

/**
 * Records or picks a photo or video. `picking` stays true until the app has
 * the file, which can be long after the picker closes: a big video is copied
 * first, or downloaded if it's only in the cloud.
 */
export function useMediaPicker({ mediaTypes, what, onPicked, onError }: Options) {
  const [picking, setPicking] = useState(false);
  const closeSignal = useCloseSignal();

  const pick = async (from: "camera" | "library") => {
    if (picking) return;
    const camera = from === "camera";
    const signal = closeSignal();
    setPicking(true);
    try {
      const permission = await (camera
        ? ImagePicker.requestCameraPermissionsAsync()
        : ImagePicker.requestMediaLibraryPermissionsAsync());
      if (!permission.granted) {
        onError(
          camera ? `Camera access is needed to record a ${what}.` : `Photo library access is needed to choose a ${what}.`,
        );
        return;
      }
      const options = { mediaTypes, ...VIDEO_PICKER_OPTIONS };
      const result = await (camera
        ? ImagePicker.launchCameraAsync(options)
        : ImagePicker.launchImageLibraryAsync(options));
      // The file can arrive after the screen was closed with Cancel.
      if (!signal?.aborted && !result.canceled && result.assets.length > 0) onPicked(result.assets[0]);
    } catch {
      onError("Couldn't open that. Try again, or choose something else.");
    } finally {
      setPicking(false);
    }
  };

  return { pick, picking };
}
