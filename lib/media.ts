import * as ImagePicker from "expo-image-picker";

import VideoClip from "@/modules/video-clip";
import { Limits } from "@/constants/limits";

// The picker hands videos over untouched: they're cut and shrunk once, by
// startVideoUpload, instead of waiting for a whole long video to convert first.
export const VIDEO_PICKER_OPTIONS = {
  videoMaxDuration: Limits.videoSeconds,
  videoExportPreset: ImagePicker.VideoExportPreset.Passthrough,
} as const;

/** What to do with a picked video, given its length in seconds. */
export function videoLengthCheck(durationS: number | null): "fits" | "trim" | "too-long" {
  // A 30-second recording can come back a few frames over.
  if (durationS === null || durationS <= Limits.videoSeconds + 0.5) return "fits";
  return VideoClip ? "trim" : "too-long";
}

// The blob name just needs to be unique and keep a real extension (Azure
// doesn't infer content type from bytes). Shared between loops (video-only)
// and stories (video + image) so AssetService's allowlist only has to be
// kept in sync with one mapping, not two that can quietly drift apart.
export function extensionForMimeType(mimeType: string): string {
  if (mimeType.includes("quicktime")) return "mov";
  if (mimeType.startsWith("video/")) return "mp4";
  if (mimeType.includes("png")) return "png";
  if (mimeType.includes("gif")) return "gif";
  if (mimeType.includes("webp")) return "webp";
  return "jpg";
}

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "gif", "webp"]);

function extensionOf(url: string): string {
  return url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
}

export function isImageUrl(url: string): boolean {
  return IMAGE_EXTENSIONS.has(extensionOf(url));
}

export function fileLabelForUrl(url: string): string {
  const ext = extensionOf(url);
  if (ext === "pdf") return "PDF document";
  if (["mp4", "mov", "webm"].includes(ext)) return "Video";
  if (["mp3", "wav", "m4a"].includes(ext)) return "Audio";
  return "Attachment";
}
