import { API_BASE_URL } from "@/shared/lib/env";
import type { Menu } from "../domain/menu";
import { mapMenu } from "./menu-mapper";
import type { MenuWire } from "./menu-wire";

const REQUEST_TIMEOUT_MS = 5000;
const REVALIDATE_SECONDS = 60;

/**
 * Thrown for every reachable failure mode: non-2xx, network failure, or a
 * 5s timeout. Never carries the raw error message — it can leak the
 * internal base URL — and is caught by app/menu/error.tsx.
 */
export class MenuUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("The public menu is unavailable");
    this.name = "MenuUnavailableError";
    this.cause = cause;
  }
}

/** The only fetch call in the codebase. */
export async function fetchPublicMenu(): Promise<Menu> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/public/menu`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new MenuUnavailableError(error);
  }

  if (!response.ok) {
    throw new MenuUnavailableError(`Unexpected status ${response.status}`);
  }

  const wire = (await response.json()) as MenuWire;
  return mapMenu(wire);
}
