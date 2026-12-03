import express, { type RequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { CORS_ORIGIN } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createRateLimiter } from "./middleware/rateLimiter.js";
import { createSessionsRouter } from "./routes/sessions.js";
import { loadDialogueContent, type DialogueContent } from "./services/dialogueLoader.js";
import { SessionStore } from "./services/sessionStore.js";

/**
 * Creates and configures the Express application.
 * @param content - The dialogue to use. Defaults to the real files in src/data. Tests can pass their own.
 * @param store - Where conversations are kept between requests.
 * @param rateLimiter - Limits requests per client (requirement N5.2). Tests can pass one with a smaller limit.
 * @returns The configured Express app.
 */
export function createApp(
  content: DialogueContent = loadDialogueContent(),
  store: SessionStore = new SessionStore(),
  rateLimiter: RequestHandler = createRateLimiter(),
) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json({ limit: "10kb" }));

  // Every API route counts towards the limit, so it goes before the routes
  app.use("/api", rateLimiter);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/sessions", createSessionsRouter(content, store));

  // Must come last, so it catches errors from everything above
  app.use(errorHandler);

  return app;
}