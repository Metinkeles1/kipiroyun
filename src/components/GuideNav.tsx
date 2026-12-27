import Link from "next/link";
import { guides } from "@/lib/guides";

/** Ders sayfalarına giden düğmeler. */
export function GuideNav({ current }: { current?: string }) {
  return (
    <nav aria-label="Ders sayfaları">
      <ul className="flex list-none! flex-wrap gap-2.5 p-0!">
        {guides
          .filter(({ path }) => path !== current)
          .map(({ path, name }) => (
            <li key={path}>
              <Link href={path} className="tab px-4!">
                {name}
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}
