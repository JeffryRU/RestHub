import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicMenu, MenuUnavailableError } from "./menu-api";

describe("fetchPublicMenu", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllGlobals();
  });

  it("returns a mapped Menu on a 200 response", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ categories: [] }), { status: 200 }),
    ) as typeof fetch;

    const menu = await fetchPublicMenu();

    expect(menu).toEqual({ categories: [] });
  });

  it("throws MenuUnavailableError on a non-2xx response", async () => {
    globalThis.fetch = vi.fn(async () => new Response("boom", { status: 500 })) as typeof fetch;

    await expect(fetchPublicMenu()).rejects.toBeInstanceOf(MenuUnavailableError);
  });

  it("throws MenuUnavailableError when fetch rejects (network failure)", async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError("network error");
    }) as typeof fetch;

    await expect(fetchPublicMenu()).rejects.toBeInstanceOf(MenuUnavailableError);
  });

  it("throws MenuUnavailableError when the request aborts via timeout", async () => {
    globalThis.fetch = vi.fn(async () => {
      const abortError = new DOMException("The operation was aborted", "TimeoutError");
      throw abortError;
    }) as typeof fetch;

    await expect(fetchPublicMenu()).rejects.toBeInstanceOf(MenuUnavailableError);
  });

  it("throws MenuUnavailableError when a 200 response body is not valid JSON", async () => {
    globalThis.fetch = vi.fn(async () => new Response("<html>not json</html>", { status: 200 })) as typeof fetch;

    await expect(fetchPublicMenu()).rejects.toBeInstanceOf(MenuUnavailableError);
  });

  it("never leaks the raw parse error message on a malformed body", async () => {
    globalThis.fetch = vi.fn(async () => new Response("not json", { status: 200 })) as typeof fetch;

    await expect(fetchPublicMenu()).rejects.toSatisfy((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      return !message.includes("JSON") && !message.includes("Unexpected token");
    });
  });
});
