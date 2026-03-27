"use client";

import { cn, getTrustScoreGradient, getTrustScoreLabel } from "@/lib/utils";
import { Shield } from "lucide-react";

interface TrustScoreBarProps {
  score: number;
  name?: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function TrustScoreBar({
  score,
  name,
  size = "md",
  showLabel = true,
}: TrustScoreBarProps) {
  const gradient = getTrustScoreGradient(score);
  const label = getTrustScoreLabel(score);

  const heights = { sm: "h-1.5", md: "h-2.5", lg: "h-3.5" };
  const textSizes = { sm: "text-xs", md: "text-sm", lg: "text-base" };

  return (
    <div className="space-y-2">
      {(name || showLabel) && (
        <div className="flex items-center justify-between">
          {name && (
            <span className={cn("font-medium text-foreground", textSizes[size])}>
              {name}
            </span>
          )}
          <div className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-muted-foreground" />
            <span className={cn("font-semibold tabular-nums", textSizes[size], {
              "text-emerald-400": score >= 80,
              "text-yellow-400": score >= 60 && score < 80,
              "text-orange-400": score >= 40 && score < 60,
              "text-red-400": score < 40,
            })}>
              {score}
            </span>
            {showLabel && (
              <span className="text-xs text-muted-foreground">· {label}</span>
            )}
          </div>
        </div>
      )}
      <div className={cn("w-full overflow-hidden rounded-full bg-secondary", heights[size])}>
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out",
            gradient
          )}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
    </div>
  );
}
