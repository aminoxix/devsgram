import * as ImagePicker from "expo-image-picker";

// iOS re-encodes to a capped-bitrate H.264 .mp4 instead of passing through a
// raw 4K/HEVC capture (see app/reels/new.tsx's note on why) -- shared so a
// future preset change only has to be made in one place. Android has no
// equivalent option; videoExportPreset is iOS-only.
export const VIDEO_EXPORT_PRESET = ImagePicker.VideoExportPreset.MediumQuality;

// The blob name just needs to be unique and keep a real extension (Azure
// doesn't infer content type from bytes). Shared between reels (video-only)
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
