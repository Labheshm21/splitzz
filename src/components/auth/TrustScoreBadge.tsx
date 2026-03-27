import { cn } from "@/lib/utils";
import { Shield, ShieldCheck, ShieldAlert, ShieldX } from "lucide-react";

interface TrustScoreBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function getTrustLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "Poor";
}

export function getTrustColor(score: number) {
  if (score >= 80) return { text: "text-emerald-400", bg: "bg-emerald-500/15", border: "border-emerald-500/30", gradient: "from-emerald-500 to-emerald-400" };
  if (score >= 60) return { text: "text-blue-400", bg: "bg-blue-500/15", border: "border-blue-500/30", gradient: "from-blue-500 to-blue-400" };
  if (score >= 40) return { text: "text-amber-400", bg: "bg-amber-500/15", border: "border-amber-500/30", gradient: "from-amber-500 to-amber-400" };
  return { text: "text-red-400", bg: "bg-red-500/15", border: "border-red-500/30", gradient: "from-red-500 to-red-400" };
}

function getTrustIcon(score: number) {
  if (score >= 80) return ShieldCheck;
  if (score >= 60) return Shield;
  if (score >= 40) return ShieldAlert;
  return ShieldX;
}

const sizeMap = {
  sm: { badge: "px-2.5 py-1 text-xs gap-1.5", icon: "h-3.5 w-3.5" },
  md: { badge: "px-3 py-1.5 text-sm gap-2", icon: "h-4 w-4" },
  lg: { badge: "px-4 py-2 text-base gap-2.5", icon: "h-5 w-5" },
};

export function TrustScoreBadge({
  score,
  size = "md",
  showLabel = true,
  className,
}: TrustScoreBadgeProps) {
  const colors = getTrustColor(score);
  const Icon = getTrustIcon(score);
  const label = getTrustLabel(score);
  const s = sizeMap[size];

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        colors.bg,
        colors.border,
        colors.text,
        s.badge,
        className
      )}
    >
      <Icon className={s.icon} />
      <span>{score}</span>
      {showLabel && (
        <span className="opacity-75">&middot; {label}</span>
      )}
    </div>
  );
}

export function TrustScoreRing({
  score,
  size = 120,
  className,
}: {
  score: number;
  size?: number;
  className?: string;
}) {
  const colors = getTrustColor(score);
  const label = getTrustLabel(score);
  const maxScore = 100;
  const percentage = Math.min(score / maxScore, 1);
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - percentage);

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className={cn("transition-all duration-1000 ease-out", colors.text)}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={cn("text-2xl font-bold", colors.text)}>{score}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
