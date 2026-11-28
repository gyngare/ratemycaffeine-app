import * as Sentry from "@sentry/nextjs";

// Server and edge error tracking. Off unless SENTRY_DSN is set (free tier is enough to start).
export function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}

// Reports errors thrown while rendering pages and route handlers.
export const onRequestError = Sentry.captureRequestError;