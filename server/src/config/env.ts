/** Settings read from environment variables, with defaults for local development (issue #72). */
export const PORT = Number(process.env.PORT ?? 3000);
export const CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";