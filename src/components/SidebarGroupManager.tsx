"use client";

import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Mail, Users } from "lucide-react";

interface SidebarGroupManagerProps {
  onCreateGroup: () => void;
}

export function SidebarGroupManager({ onCreateGroup }: SidebarGroupManagerProps) {
  const { groups, activeGroupId, setActiveGroup } = useStore();

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Groups</h3>
        </div>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={onCreateGroup}>
          <Mail className="h-3.5 w-3.5" />
          Create
        </Button>
      </div>

      <div className="space-y-1.5">
        {groups.map((group) => (
          <button
            key={group.id}
            onClick={() => setActiveGroup(group.id)}
            className={cn(
              "w-full rounded-lg border px-3 py-2 text-left text-sm transition-all cursor-pointer",
              activeGroupId === group.id
                ? "border-primary/50 bg-primary/10 text-foreground"
                : "border-border/50 bg-secondary/10 text-muted-foreground hover:text-foreground"
            )}
          >
            {group.name}
          </button>
        ))}
      </div>
    </div>
  );
}
