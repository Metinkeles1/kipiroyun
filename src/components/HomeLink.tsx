"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./EndButtons";

/** Ana sayfa dışında, her sayfanın sağ üstündeki dönüş düğmesi */
export function HomeLink() {
  if (usePathname() === "/") return null;
  return (
    <Link href="/" className="tab gap-1.5 px-3!">
      <Icon name="home" className="size-6" />
      Ana sayfa
    </Link>
  );
}
