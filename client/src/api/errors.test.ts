import { describe, expect, it } from "vitest";
import { ApiError, describeError } from "./errors";

describe("describeError (#67, #97)", () => {
  it("says the server couldn't be reached only when no response came back", () => {
    expect(describeError(new TypeError("Failed to fetch"), false)).toEqual({
      message: "Could not reach the server. Check your internet connection, then try again.",
      action: "retry",
    });
    expect(describeError(new ApiError(500, "Request failed with status 500", false), true).message).toMatch(
      /^Could not reach the server.*send your reply again\.$/,
    );
  });

  it("offers a new conversation when the conversation is not found (404)", () => {
    expect(describeError(new ApiError(404, "Conversation not found. Please start a new one."), true)).toEqual({
      message: "This conversation has expired. Start a new conversation to carry on.",
      action: "restart",
    });
  });

  it("offers a new conversation when the conversation has already ended (409)", () => {
    expect(describeError(new ApiError(409, "This conversation has already ended."), true).action).toBe("restart");
  });

  it("shows the server's own message for a bad request or too many requests", () => {
    const tooLong = new ApiError(400, "Questions must be 200 characters or fewer.");
    expect(describeError(tooLong, true)).toEqual({ message: tooLong.message, action: "none" });
    const tooMany = new ApiError(429, "Too many requests. Please wait a moment and try again.");
    expect(describeError(tooMany, true).message).toBe(tooMany.message);
  });

  it("gives a general message for a server error, without internal details", () => {
    expect(describeError(new ApiError(500, "Something went wrong in the conversation."), false)).toEqual({
      message: "Something went wrong on our side. Please try again.",
      action: "retry",
    });
  });
});
