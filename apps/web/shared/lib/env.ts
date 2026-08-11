const DEV_DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";

function resolveApiBaseUrl(): string {
  const value = process.env.API_BASE_URL;

  if (value) {
    return value;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("API_BASE_URL must be set in production");
  }

  return DEV_DEFAULT_API_BASE_URL;
}

/**
 * Backend base URL for domains/menu/infrastructure. Server-only: never a
 * NEXT_PUBLIC_ variable, because this app never fetches from the browser.
 *
 * Resolved eagerly at module load: an unset value throws immediately in
 * production instead of silently pointing live traffic at localhost. In
 * development it falls back to the SQLite-backed apps/api default.
 */
export const API_BASE_URL = resolveApiBaseUrl();
