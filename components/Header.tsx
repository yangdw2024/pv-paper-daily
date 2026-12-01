"use client";

import { usePathname } from "next/navigation";
import { UserMenu } from "./UserMenu";

export function Header() {
  const pathname = usePathname();
  return (
    <header className="border-b bg-white/80 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-3 group">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-solar-400 to-solar-700 flex items-center justify-center text-white shadow-sm group-hover:shadow-md transition-shadow">
            <span className="text-lg">🔆</span>
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900 leading-tight">光晶研选</div>
            <div className="text-[11px] text-slate-500 leading-tight">SolarPaper · 光伏论文每日精选</div>
          </div>
        </a>
        <nav className="flex items-center gap-1 text-sm">
          <NavLink href="/" active={pathname === "/"}>首页</NavLink>
          <NavLink href="/papers" active={pathname?.startsWith("/papers")}>论文库</NavLink>
          <NavLink href="/about" active={pathname === "/about"}>关于</NavLink>
          <div className="ml-2">
            <UserMenu />
          </div>
        </nav>
      </div>
    </header>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className={`px-3 py-1.5 rounded-lg transition-colors ${
        active ? "bg-solar-100 text-solar-700 font-medium" : "text-slate-600 hover:bg-slate-50"
      }`}
    >
      {children}
    </a>
  );
}
