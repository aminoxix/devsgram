import VideoClip from "@/modules/video-clip";
import { Limits } from "@/constants/limits";
import { uploadAsset } from "@/lib/api";
import { extensionForMimeType } from "@/lib/media";

export type EarlyUpload = {
  /** The uploaded file's address. Sends the file again if the early try failed. */
  finish: () => Promise<string>;
};

// Starts sending a file as soon as it's picked, so it's usually already there
// by the time a caption is written and "Post" is tapped. A file that's picked
// and then dropped stays in storage until its owner deletes their account.
function early(send: () => Promise<string>): EarlyUpload {
  let upload = send();
  // A failed early try is dealt with in finish(), not as an unhandled error.
  upload.catch(() => {});
  return {
    finish: () => {
      upload = upload.catch(send);
      return upload;
    },
  };
}

export function startUpload(uri: string, fileName: string, mimeType: string): EarlyUpload {
  return early(() => uploadAsset(uri, fileName, mimeType));
}

// Cuts a video to the allowed length and shrinks it on the phone, then sends
// it. A retry reuses the finished cut. On web the video goes as it is.
export function startVideoUpload(uri: string, name: string, mimeType: string, startS = 0): EarlyUpload {
  let clip: string | undefined;
  return early(async () => {
    if (!VideoClip) return uploadAsset(uri, `${name}.${extensionForMimeType(mimeType)}`, mimeType);
    clip ??= await VideoClip.prepare(uri, startS, Limits.videoSeconds);
    return uploadAsset(clip, `${name}.mp4`, "video/mp4");
  });
}
