import { requireOptionalNativeModule } from "expo";

type VideoClipModule = {
  /** Cuts `lengthS` seconds from `startS` and returns the new file's address. */
  prepare(uri: string, startS: number, lengthS: number): Promise<string>;
};

// Missing on web, where a video can't be cut.
export default requireOptionalNativeModule<VideoClipModule>("VideoClip");
