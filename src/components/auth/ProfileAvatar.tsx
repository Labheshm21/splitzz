"use client";

import { cn } from "@/lib/utils";

interface ProfileAvatarProps {
  name: string;
  avatarUrl: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  onClick?: () => void;
}

const sizeMap = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(name: string): string {
  const colors = [
    "from-emerald-500 to-teal-600",
    "from-blue-500 to-indigo-600",
    "from-purple-500 to-violet-600",
    "from-pink-500 to-rose-600",
    "from-amber-500 to-orange-600",
    "from-cyan-500 to-sky-600",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function ProfileAvatar({
  name,
  avatarUrl,
  size = "md",
  className,
  onClick,
}: ProfileAvatarProps) {
  const initials = getInitials(name || "U");
  const gradient = getAvatarColor(name || "User");

  if (avatarUrl) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-full ring-2 ring-border/50 transition-all hover:ring-primary/50",
          sizeMap[size],
          onClick && "cursor-pointer",
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl}
          alt={name}
          className="h-full w-full object-cover"
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-border/50 transition-all hover:ring-primary/50",
        sizeMap[size],
        gradient,
        onClick && "cursor-pointer",
        className
      )}
    >
      {initials}
    </button>
  );
}
