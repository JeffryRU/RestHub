import { getPublicMenu } from "@/domains/menu/application/get-public-menu";
import { MenuBoard } from "@/domains/menu/presentation/menu-board";

export default async function MenuPage() {
  const menu = await getPublicMenu();

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col">
      <h1 className="px-4 pt-8 pb-4 font-display text-[2.75rem] leading-none text-bone">Menú</h1>
      <MenuBoard menu={menu} />
    </main>
  );
}
