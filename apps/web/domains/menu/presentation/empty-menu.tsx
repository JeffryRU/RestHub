/** The deliberate empty-catalog screen. Quiet, centered, no red — visually
 * distinct from app/menu/error.tsx so a diner never confuses "nothing here
 * yet" with "the menu failed to load". */
export function EmptyMenu() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-24 text-center">
      <p className="font-description text-[1rem] text-bone-dim italic">
        El menú aún no está publicado.
      </p>
    </div>
  );
}
