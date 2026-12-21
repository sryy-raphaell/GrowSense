"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const aktif = usePathname() === href;
  return (
    <Link href={href} aria-current={aktif ? "page" : undefined}>
      {children}
    </Link>
  );
}
