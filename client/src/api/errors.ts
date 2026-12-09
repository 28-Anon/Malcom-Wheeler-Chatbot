/** An error response from the server, with its HTTP status. */
export class ApiError extends Error {
  readonly status: number;
  /** False when the response didn't come from our server (for example, the dev proxy couldn't reach it). */
  readonly reachedServer: boolean;

  constructor(status: number, message: string, reachedServer = true) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.reachedServer = reachedServer;
  }
}

/** What the user should be told about an error, and which button to offer. */
export interface ErrorNotice {
  message: string;
  /** "retry" offers Try again, "restart" offers Start a new conversation, "none" offers no button. */
  action: "retry" | "restart" | "none";
}

/**
 * Turns an error from the API into a plain message saying what happened and what to do next (issues #67, #97).
 * @param error - Whatever the API call threw.
 * @param inConversation - True if a conversation is already on screen, so the user can simply send again.
 */
export function describeError(error: unknown, inConversation: boolean): ErrorNotice {
  const sendAgain = inConversation ? "send your reply again" : "try again";

  // No response from our server at all: network down, server off, or the proxy couldn't reach it
  if (!(error instanceof ApiError) || !error.reachedServer) {
    return {
      message: `Could not reach the server. Check your internet connection, then ${sendAgain}.`,
      action: inConversation ? "none" : "retry",
    };
  }

  switch (error.status) {
    case 0: // no conversation started on this page (e.g. after a reset)
    case 404: // the server no longer has this conversation (e.g. it expired)
      return {
        message: "This conversation has expired. Start a new conversation to carry on.",
        action: "restart",
      };
    case 409:
      return { message: "This conversation has already ended. Start a new conversation to carry on.", action: "restart" };
    case 400: // the server explains what was wrong with the request, e.g. a question that's too long
    case 429: // too many requests: the server says to wait
      return { message: error.message, action: inConversation ? "none" : "retry" };
    default:
      return {
        message: `Something went wrong on our side. Please ${sendAgain}.`,
        action: inConversation ? "none" : "retry",
      };
  }
}
