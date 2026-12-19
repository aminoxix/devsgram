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
