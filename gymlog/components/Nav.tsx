"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/util";

const TABS = [
  { href: "/", label: "Home", icon: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10" },
  { href: "/routines", label: "Routines", icon: "M5 6h14M5 12h14M5 18h9" },
  { href: "/history", label: "History", icon: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" },
  { href: "/exercises", label: "Exercises", icon: "M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" },
  { href: "/settings", label: "Settings", icon: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" },
];

export default function Nav() {
  const path = usePathname();
  if (path.startsWith("/login") || path.startsWith("/workout/")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-[#0b0c0e]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-xl">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cx("flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px]", active ? "text-accent" : "text-zinc-500")}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d={t.icon} />
              </svg>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
