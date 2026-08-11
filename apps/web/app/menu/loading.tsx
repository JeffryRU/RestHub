const GHOST_ROW_COUNT = 4;

/**
 * Server-rendered skeleton: one sticky band + 4 ghost rows. Rarely seen
 * behind the 60s revalidation window; it exists for a cold cache and for a
 * retry after app/menu/error.tsx. No animation — the page's motion budget
 * is zero, deliberately (design.md).
 *
 * The sr-only status text is a sibling of the hidden skeleton, not a
 * descendant: `aria-hidden` removes its entire subtree from the
 * accessibility tree, so nesting the announcement under it would silence
 * it entirely.
 */
export default function MenuLoading() {
  return (
    <>
      <span className="sr-only" role="status">
        Cargando menú
      </span>
      <div className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col" aria-hidden="true">
        <div className="sticky top-0 z-10 h-11 bg-ground-raised" />
        <ul className="flex flex-col gap-4 px-4 py-4">
          {Array.from({ length: GHOST_ROW_COUNT }, (_, index) => (
            <li key={index} className="h-14 rounded-sm bg-ground-raised/60" />
          ))}
        </ul>
      </div>
    </>
  );
}
