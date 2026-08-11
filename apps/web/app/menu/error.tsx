"use client"; // Error boundaries must be Client Components.

/**
 * `error` is deliberately never destructured or rendered: it can carry the
 * internal base URL or a raw parser message (menu-api.ts's own
 * MenuUnavailableError comment states the same rule from the throw side).
 * Only the full type is kept, matching the Error prop Next.js always
 * passes to error.js.
 *
 * `retry()`, not `reset()`: `retry` re-fetches and re-renders the segment
 * (Next.js 16.3 error.js reference), which is what "Reintentar" must do
 * once the backend recovers; `reset()` only clears local error state
 * without re-fetching, so it stays broken.
 */
export default function MenuError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="font-display text-[1.125rem] text-bone">Menú no disponible</p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-11 min-w-11 rounded-[2px] border border-lima px-6 py-2 font-display text-[1rem] text-lima"
      >
        Reintentar
      </button>
    </div>
  );
}
