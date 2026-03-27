"use client";

import { useStore } from "@/lib/store";
import { cn, formatDate } from "@/lib/utils";
import { Bell, BellRing, AlertTriangle, Send, Check } from "lucide-react";
import { Button } from "./ui/button";

export function NudgeQueue() {
  const { nudges, getUserById, sendNudge } = useStore();
  const pendingNudges = nudges.filter((n) => n.status === "pending");
  const sentNudges = nudges.filter((n) => n.status === "sent");

  if (nudges.length === 0) {
    return (
      <div className="rounded-xl border border-border/50 bg-card/50 p-6 text-center">
        <Bell className="mx-auto h-8 w-8 text-muted-foreground/40" />
        <p className="mt-2 text-sm text-muted-foreground">No nudges yet</p>
      </div>
    );
  }

  const levelConfig = {
    friendly: {
      icon: Bell,
      bg: "bg-blue-500/10",
      text: "text-blue-400",
      border: "border-blue-500/20",
      label: "Friendly",
    },
    warning: {
      icon: BellRing,
      bg: "bg-yellow-500/10",
      text: "text-yellow-400",
      border: "border-yellow-500/20",
      label: "Warning",
    },
    critical: {
      icon: AlertTriangle,
      bg: "bg-red-500/10",
      text: "text-red-400",
      border: "border-red-500/20",
      label: "Critical",
    },
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Nudges
        </h3>
        {pendingNudges.length > 0 && (
          <span className="flex h-5 items-center rounded-full bg-red-500/10 px-2 text-[10px] font-bold text-red-400">
            {pendingNudges.length} pending
          </span>
        )}
      </div>

      <div className="space-y-2">
        {nudges.map((nudge, i) => {
          const config = levelConfig[nudge.level];
          const Icon = config.icon;
          const fromUser = getUserById(nudge.fromUserId);

          return (
            <div
              key={nudge.id}
              className={cn(
                "rounded-xl border p-3.5 transition-all duration-300 animate-slide-up",
                config.border,
                nudge.status === "sent" ? "opacity-50" : config.bg
              )}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start gap-3">
                <div className={cn("mt-0.5 rounded-lg p-1.5", config.bg)}>
                  <Icon className={cn("h-4 w-4", config.text)} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("text-[10px] font-semibold uppercase tracking-wider", config.text)}>
                      {config.label}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(nudge.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-foreground/80">{nudge.message}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    From {fromUser?.name.split(" ")[0] || "Unknown"}
                  </p>
                </div>
                {nudge.status === "pending" ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className={cn("shrink-0 gap-1", config.text)}
                    onClick={() => sendNudge(nudge.id)}
                  >
                    <Send className="h-3 w-3" />
                    Remind
                  </Button>
                ) : (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                    <Check className="h-3 w-3" /> Sent
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
