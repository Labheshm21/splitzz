"use client";

import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { AlertTriangle, ShieldCheck, ShieldX } from "lucide-react";

export function TrustScorePolicyCard() {
  const { trustScorePolicyRules } = useStore();

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Trust Score Terms & Conditions</h3>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">
        Your score reflects payment behavior. Higher score builds confidence in groups; repeated delays trigger stricter consequences.
      </p>

      <div className="space-y-2.5">
        {trustScorePolicyRules.map((rule) => (
          <div key={rule.id} className="rounded-lg border border-border/60 bg-secondary/20 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{rule.title}</p>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold",
                  rule.impact >= 0
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-red-500/15 text-red-400"
                )}
              >
                {rule.impact >= 0 ? `+${rule.impact}` : rule.impact}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{rule.description}</p>
            <p className="mt-2 flex items-start gap-1.5 text-xs text-foreground/90">
              {rule.impact < 0 ? (
                <ShieldX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-400" />
              )}
              <span>{rule.consequence}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-lg border border-border/60 bg-secondary/20 p-3 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">What happens after score drops?</p>
        <ul className="mt-1 space-y-1">
          <li>- Below 60: Teammates see warning signals on your profile.</li>
          <li>- Below 45: You get escalated reminders and stricter payment nudges.</li>
          <li>- Continued delays: More penalties may apply and invites can be limited.</li>
        </ul>
      </div>
    </div>
  );
}
