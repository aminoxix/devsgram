import { uploadAsset } from "@/lib/api";
import { startUpload, startVideoUpload } from "@/lib/earlyUpload";
import { videoLengthCheck } from "@/lib/media";
import VideoClip from "@/modules/video-clip";

jest.mock("@/lib/api", () => ({ uploadAsset: jest.fn() }));
jest.mock("@/modules/video-clip", () => ({ __esModule: true, default: { prepare: jest.fn() } }));
const send = uploadAsset as jest.Mock;
const prepare = VideoClip!.prepare as jest.Mock;

beforeEach(() => {
  send.mockReset();
  prepare.mockReset();
});

test("sends once, before finish is called", async () => {
  send.mockResolvedValue("https://files/a.mp4");
  const upload = startUpload("file:///a.mp4", "a.mp4", "video/mp4");
  expect(send).toHaveBeenCalledTimes(1);
  await expect(upload.finish()).resolves.toBe("https://files/a.mp4");
  await expect(upload.finish()).resolves.toBe("https://files/a.mp4");
  expect(send).toHaveBeenCalledTimes(1);
});

test("tries again when the early try failed", async () => {
  send.mockRejectedValueOnce(new Error("offline")).mockResolvedValue("https://files/a.mp4");
  const upload = startUpload("file:///a.mp4", "a.mp4", "video/mp4");
  await expect(upload.finish()).resolves.toBe("https://files/a.mp4");
  expect(send).toHaveBeenCalledTimes(2);
});

test("a later tap on Post can still succeed after two failures", async () => {
  send.mockRejectedValueOnce(new Error("offline")).mockRejectedValueOnce(new Error("offline"));
  send.mockResolvedValue("https://files/a.mp4");
  const upload = startUpload("file:///a.mp4", "a.mp4", "video/mp4");
  await expect(upload.finish()).rejects.toThrow("offline");
  await expect(upload.finish()).resolves.toBe("https://files/a.mp4");
  expect(send).toHaveBeenCalledTimes(3);
});

test("a video is cut to 30 seconds from the chosen start, then sent as an mp4", async () => {
  prepare.mockResolvedValue("file:///clip.mp4");
  send.mockResolvedValue("https://files/clip.mp4");
  const upload = startVideoUpload("file:///long.mov", "loop", "video/quicktime", 12);
  await expect(upload.finish()).resolves.toBe("https://files/clip.mp4");
  expect(prepare).toHaveBeenCalledWith("file:///long.mov", 12, 30);
  expect(send).toHaveBeenCalledWith("file:///clip.mp4", "loop.mp4", "video/mp4", expect.anything());
});

test("a failed cut is tried again at once, a failed send keeps the cut", async () => {
  prepare.mockRejectedValueOnce(new Error("busy")).mockResolvedValue("file:///clip.mp4");
  send.mockRejectedValueOnce(new Error("offline")).mockResolvedValue("https://files/clip.mp4");
  const upload = startVideoUpload("file:///a.mp4", "loop", "video/mp4");
  await expect(upload.finish()).resolves.toBe("https://files/clip.mp4");
  expect(prepare).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenCalledTimes(2);
});

test("a video that can't be converted goes as it is, unless it's too long", async () => {
  prepare.mockRejectedValue(new Error("no encoder"));
  send.mockResolvedValue("https://files/a.mov");
  await expect(startVideoUpload("file:///a.mov", "loop", "video/quicktime").finish()).resolves.toBe("https://files/a.mov");
  expect(send).toHaveBeenCalledWith("file:///a.mov", "loop.mov", "video/quicktime", expect.anything());

  send.mockClear();
  await expect(startVideoUpload("file:///a.mov", "loop", "video/quicktime", 0).finish()).rejects.toThrow("no encoder");
  expect(send).not.toHaveBeenCalled();
});

test("a cancelled upload is told to stop and never starts again", async () => {
  send.mockImplementation(
    (_uri, _name, _type, { signal }) =>
      new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("stopped")))),
  );
  const upload = startUpload("file:///a.mp4", "a.mp4", "video/mp4");
  const finished = upload.finish();
  upload.cancel();
  await expect(finished).rejects.toThrow("stopped");
  await expect(upload.finish()).rejects.toThrow("stopped");
  expect(send).toHaveBeenCalledTimes(1);
});

test("reports each step, and starts over after a failed send", async () => {
  prepare.mockResolvedValue("file:///clip.mp4");
  send.mockImplementationOnce(async (_uri, _name, _type, { onProgress }) => {
    onProgress(0.5);
    throw new Error("offline");
  });
  send.mockImplementationOnce(async (_uri, _name, _type, { onProgress }) => {
    onProgress(0.254);
    onProgress(1);
    return "https://files/clip.mp4";
  });
  const upload = startVideoUpload("file:///a.mp4", "loop", "video/mp4");
  const seen = [upload.getState()];
  const stop = upload.subscribe(() => seen.push(upload.getState()));
  await upload.finish();
  expect(seen).toEqual(["preparing", 0, 50, "failed", 0, 25, 100, "done"]);
  stop();
});

test("only a video over 30 seconds goes to the trimmer", () => {
  expect(videoLengthCheck(12)).toBe("fits");
  expect(videoLengthCheck(30.2)).toBe("fits");
  expect(videoLengthCheck(31)).toBe("trim");
  expect(videoLengthCheck(null)).toBe("fits");
});
