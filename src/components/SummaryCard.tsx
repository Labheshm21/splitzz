"use client";

import { cn, formatCurrency } from "@/lib/utils";
import { type LucideIcon } from "lucide-react";

interface SummaryCardProps {
  title: string;
  amount: number;
  icon: LucideIcon;
  variant: "owed" | "lent" | "net" | "score";
  subtitle?: string;
}

export function SummaryCard({ title, amount, icon: Icon, variant, subtitle }: SummaryCardProps) {
  const colorMap = {
    owed: "from-red-500/10 to-red-500/5 border-red-500/20",
    lent: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20",
    net: "from-blue-500/10 to-blue-500/5 border-blue-500/20",
    score: "from-violet-500/10 to-violet-500/5 border-violet-500/20",
  };

  const iconColorMap = {
    owed: "text-red-400 bg-red-500/10",
    lent: "text-emerald-400 bg-emerald-500/10",
    net: "text-blue-400 bg-blue-500/10",
    score: "text-violet-400 bg-violet-500/10",
  };

  const amountColorMap = {
    owed: "text-red-400",
    lent: "text-emerald-400",
    net: amount >= 0 ? "text-emerald-400" : "text-red-400",
    score: "text-violet-400",
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border bg-gradient-to-br p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg",
        colorMap[variant]
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className={cn("text-2xl font-bold tracking-tight", amountColorMap[variant])}>
            {variant === "score" ? amount : formatCurrency(Math.abs(amount))}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className={cn("rounded-lg p-2.5", iconColorMap[variant])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-white/[0.02]" />
    </div>
  );
}
