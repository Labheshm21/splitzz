"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfileMenu } from "./ProfileMenu";
import { useAuthStore } from "@/lib/auth-store";

export function Navbar() {
  const { user } = useAuthStore();
  const pathname = usePathname();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-card/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20">
              <Wallet className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-bold text-foreground tracking-tight">TrustSplit</span>
          </Link>

          {pathname === "/profile" && (
            <Link
              href="/dashboard"
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          )}
        </div>

        <ProfileMenu />
      </div>
    </header>
  );
}
