import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";

import { ApiError, apiFetch, clearToken, getToken } from "@/lib/api";
import { loadSession } from "@/lib/session";

jest.mock("@/lib/api", () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  return { ApiError, apiFetch: jest.fn(), clearToken: jest.fn(), getToken: jest.fn() };
});

const user = { id: "u1", username: "ada" };
const fetchMe = jest.mocked(apiFetch);

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  jest.mocked(getToken).mockResolvedValue("token");
});
afterEach(() => {
  jest.useRealTimers();
});

test("asks nothing when no one is signed in", async () => {
  jest.mocked(getToken).mockResolvedValue(null);
  expect(await loadSession(1)).toBeNull();
  expect(fetchMe).not.toHaveBeenCalled();
});

test("signs out when the server rejects the session", async () => {
  fetchMe.mockRejectedValue(new ApiError(401, "Unauthorized"));
  expect(await loadSession(Infinity)).toBeNull();
  expect(clearToken).toHaveBeenCalledTimes(1);
  expect(fetchMe).toHaveBeenCalledTimes(1);
});

test("keeps the session and tries again after any other failure", async () => {
  fetchMe
    .mockRejectedValueOnce(new TypeError("Network request failed"))
    .mockRejectedValueOnce(new ApiError(429, "Too many requests"))
    .mockRejectedValueOnce(new ApiError(503, "Unavailable"))
    .mockResolvedValueOnce(user);
  const session = loadSession(Infinity);
  await jest.advanceTimersByTimeAsync(2000 + 4000 + 8000);
  expect(await session).toEqual(user);
  expect(clearToken).not.toHaveBeenCalled();
});

test("gives up after the allowed attempts without signing out", async () => {
  fetchMe.mockRejectedValue(new ApiError(503, "Unavailable"));
  const session = expect(loadSession(3)).rejects.toThrow("Unavailable");
  await jest.advanceTimersByTimeAsync(60000);
  await session;
  expect(fetchMe).toHaveBeenCalledTimes(3);
  expect(clearToken).not.toHaveBeenCalled();
});
