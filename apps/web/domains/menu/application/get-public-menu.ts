import type { Menu } from "../domain/menu";
import { fetchPublicMenu } from "../infrastructure/menu-api";

/**
 * The public menu use case. Imports infrastructure directly rather than
 * through an injected port: the logic worth abstracting already lives in
 * the mapper (a pure function, no I/O), and keeping app/ free of any
 * infrastructure import is what makes "no fetch/HTTP/wire type outside
 * infrastructure/" a literal, one-command grep.
 */
export async function getPublicMenu(): Promise<Menu> {
  return fetchPublicMenu();
}
