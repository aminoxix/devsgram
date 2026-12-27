import VideoClip from "@/modules/video-clip";
import { Limits } from "@/constants/limits";
import { uploadAsset } from "@/lib/api";
import { extensionForMimeType } from "@/lib/media";

/** "preparing" is cutting and shrinking a video on the phone; a number is the percentage sent. */
export type UploadState = "preparing" | number | "done" | "failed";

type SetState = (state: UploadState) => void;

export type EarlyUpload = {
  /** The uploaded file's address. Sends the file again if the early try failed. */
  finish: () => Promise<string>;
  /** Stops sending. For a file that's dropped before it's posted. */
  cancel: () => void;
  getState: () => UploadState;
  /** Calls back on every change of state. Returns how to stop. */
  subscribe: (onChange: () => void) => () => void;
};

// Starts sending a file as soon as it's picked, so it's usually already there
// by the time a caption is written and "Post" is tapped. A file that had fully
// arrived before it was dropped stays in storage until its owner deletes their
// account.
function early(send: (setState: SetState, signal: AbortSignal) => Promise<string>): EarlyUpload {
  const canceller = new AbortController();
  let state: UploadState = 0;
  const listeners = new Set<() => void>();
  const setState = (next: UploadState) => {
    if (next === state) return;
    state = next;
    listeners.forEach((onChange) => onChange());
  };

  const start = async () => {
    try {
      const address = await send(setState, canceller.signal);
      setState("done");
      return address;
    } catch (e) {
      setState("failed");
      throw e;
    }
  };

  let upload = start();
  // A failed early try is dealt with in finish(), not as an unhandled error.
  upload.catch(() => {});
  return {
    finish: () => {
      upload = upload.catch((e) => {
        if (canceller.signal.aborted) throw e;
        return start();
      });
      return upload;
    },
    cancel: () => canceller.abort(),
    getState: () => state,
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}

type PickedFile = { uri: string; fileName: string; mimeType: string };

function send({ uri, fileName, mimeType }: PickedFile, setState: SetState, signal: AbortSignal) {
  setState(0);
  return uploadAsset(uri, fileName, mimeType, {
    onProgress: (sent) => setState(Math.round(sent * 100)),
    signal,
  });
}

export function startUpload(uri: string, fileName: string, mimeType: string): EarlyUpload {
  return early((setState, signal) => send({ uri, fileName, mimeType }, setState, signal));
}

/**
 * Shrinks a video on the phone, then sends it. `cutFrom` is where the part to
 * keep starts, in seconds; leave it out for a video that's within the limit.
 */
export function startVideoUpload(uri: string, name: string, mimeType: string, cutFrom?: number): EarlyUpload {
  const original = { uri, fileName: `${name}.${extensionForMimeType(mimeType)}`, mimeType };
  // Kept, so a retry after a failed send doesn't convert again.
  let ready: PickedFile | undefined;

  const convert = async (): Promise<PickedFile> => {
    // Missing on web, where the video goes as it is.
    if (!VideoClip) return original;
    const prepare = VideoClip.prepare.bind(VideoClip, uri, cutFrom ?? 0, Limits.videoSeconds);
    try {
      // Twice, because leaving the app can interrupt a conversion.
      return { uri: await prepare().catch(prepare), fileName: `${name}.mp4`, mimeType: "video/mp4" };
    } catch (e) {
      // Not every phone can convert every video. One that's short enough can
      // still go as it is.
      if (cutFrom !== undefined) throw e;
      return original;
    }
  };

  return early(async (setState, signal) => {
    if (!ready) {
      if (VideoClip) setState("preparing");
      ready = await convert();
    }
    return send(ready, setState, signal);
  });
}
