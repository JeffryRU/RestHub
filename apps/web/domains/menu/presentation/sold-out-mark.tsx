/** Static "Agotado" badge. Never carries a boolean prop — callers decide
 * whether to render it at all by reading their own domain data. */
export function SoldOutMark() {
  return (
    <span className="shrink-0 rounded-[2px] border border-agotado/60 px-1.5 py-0.5 text-[0.833rem] tracking-wide text-agotado uppercase">
      Agotado
    </span>
  );
}
