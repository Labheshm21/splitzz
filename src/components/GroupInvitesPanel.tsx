"use client";

import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";
import { MailCheck, MailPlus, Link as LinkIcon } from "lucide-react";

export function GroupInvitesPanel() {
  const { activeGroupId, getInvitesForGroup } = useStore();
  const invites = getInvitesForGroup(activeGroupId);

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <MailPlus className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Group Invites</h3>
      </div>

      {invites.length === 0 ? (
        <p className="text-xs text-muted-foreground">No invites sent for this group yet.</p>
      ) : (
        <div className="space-y-2">
          {invites.map((invite) => (
            <div key={invite.id} className="rounded-lg border border-border/60 bg-secondary/20 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-foreground">{invite.email}</p>
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {invite.status}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                <MailCheck className="h-3 w-3" />
                <span>{formatDate(invite.sentAt)}</span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                <LinkIcon className="h-3 w-3" />
                <span className="truncate">{invite.inviteLink}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
