"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Settings, LogOut } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { ProfileAvatar } from "./ProfileAvatar";

export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, logout } = useAuthStore();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  if (!user) return null;

  const handleNav = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  const handleLogout = () => {
    setOpen(false);
    logout();
    router.push("/login");
  };

  return (
    <div ref={menuRef} className="relative">
      <ProfileAvatar
        name={user.name}
        avatarUrl={user.avatarUrl}
        size="sm"
        onClick={() => setOpen(!open)}
      />

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-border/50 bg-card p-1.5 shadow-2xl shadow-black/30 animate-scale-in z-50">
          <div className="border-b border-border/50 px-3 py-2.5 mb-1">
            <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>

          <button
            onClick={() => handleNav("/profile")}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground/80 hover:bg-secondary/80 hover:text-foreground transition-colors cursor-pointer"
          >
            <User className="h-4 w-4" />
            View Profile
          </button>
          <button
            onClick={() => handleNav("/profile?edit=true")}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground/80 hover:bg-secondary/80 hover:text-foreground transition-colors cursor-pointer"
          >
            <Settings className="h-4 w-4" />
            Edit Profile
          </button>

          <div className="my-1 border-t border-border/50" />

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
