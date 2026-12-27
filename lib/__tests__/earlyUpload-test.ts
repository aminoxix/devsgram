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
  expect(send).toHaveBeenCalledWith("file:///clip.mp4", "loop.mp4", "video/mp4");
});

test("a failed send doesn't cut the video again, a failed cut does", async () => {
  prepare.mockRejectedValueOnce(new Error("busy")).mockResolvedValue("file:///clip.mp4");
  send.mockRejectedValueOnce(new Error("offline")).mockResolvedValue("https://files/clip.mp4");
  const upload = startVideoUpload("file:///a.mp4", "loop", "video/mp4");
  await expect(upload.finish()).rejects.toThrow("offline");
  await expect(upload.finish()).resolves.toBe("https://files/clip.mp4");
  expect(prepare).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenCalledTimes(2);
});

test("only a video over 30 seconds goes to the trimmer", () => {
  expect(videoLengthCheck(12)).toBe("fits");
  expect(videoLengthCheck(30.2)).toBe("fits");
  expect(videoLengthCheck(31)).toBe("trim");
  expect(videoLengthCheck(null)).toBe("fits");
});
