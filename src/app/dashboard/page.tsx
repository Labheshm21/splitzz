"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { getGroups, type Group as ApiGroup } from "@/lib/api";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/auth/Navbar";
import { Dashboard } from "@/components/Dashboard";
import { TrustScorePolicyCard } from "@/components/TrustScorePolicyCard";
import { CreateGroupModal } from "@/components/CreateGroupModal";
import { EditProfileModal } from "@/components/auth/EditProfileModal";
import { ProfileAvatar } from "@/components/auth/ProfileAvatar";
import { TrustScoreBadge, TrustScoreRing, getTrustLabel, getTrustColor } from "@/components/auth/TrustScoreBadge";
import { cn } from "@/lib/utils";
import {
  Home,
  FileText,
  Users,
  ChevronDown,
  UserCircle,
  Edit3,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

type Tab = "dashboard" | "terms" | "groups" | "profile";

export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardShell />
    </AuthGuard>
  );
}

function DashboardShell() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [groupsOpen, setGroupsOpen] = useState(true);
  const [groupModalOpen, setGroupModalOpen] = useState(false);

  const [apiGroups, setApiGroups] = useState<ApiGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const fetchGroups = useCallback(async () => {
    setLoadingGroups(true);
    try {
      const data = await getGroups();
      setApiGroups(data);
    } catch {
      /* sidebar groups are non-critical */
    } finally {
      setLoadingGroups(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const handleGroupCreated = () => {
    setGroupModalOpen(false);
    fetchGroups();
  };

  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <div className="flex flex-1">
        {/* Left Sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 flex-col border-r border-border/50 bg-card/30 md:flex overflow-y-auto">
          <nav className="flex flex-col gap-0.5 p-2">
            <button
              onClick={() => setTab("dashboard")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                tab === "dashboard"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )}
            >
              <Home className="h-4 w-4" />
              Dashboard
            </button>

            {/* My Groups - collapsible */}
            <div>
              <button
                onClick={() => { setGroupsOpen(!groupsOpen); setTab("groups"); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                  tab === "groups"
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  My Groups
                </span>
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", groupsOpen && "rotate-180")} />
              </button>

              {groupsOpen && (
                <div className="ml-4 mt-1 space-y-0.5 border-l border-border/50 pl-2">
                  {loadingGroups ? (
                    <div className="flex items-center justify-center py-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                    </div>
                  ) : apiGroups.length === 0 ? (
                    <p className="px-2.5 py-1.5 text-xs text-muted-foreground">No groups yet</p>
                  ) : (
                    apiGroups.map((group) => (
                      <button
                        key={group.id}
                        onClick={() => router.push(`/groups/${group.id}`)}
                        className="w-full rounded-md px-2.5 py-1.5 text-left text-xs transition-all cursor-pointer text-muted-foreground hover:bg-secondary/30 hover:text-foreground"
                      >
                        {group.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setTab("profile")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                tab === "profile"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )}
            >
              <UserCircle className="h-4 w-4" />
              Profile
            </button>

            <button
              onClick={() => setTab("terms")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                tab === "terms"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )}
            >
              <FileText className="h-4 w-4" />
              Terms & Conditions
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {(tab === "dashboard" || tab === "groups") && <Dashboard onCreateGroup={() => setGroupModalOpen(true)} groups={apiGroups} />}
          {tab === "profile" && <ProfileEmbed />}
          {tab === "terms" && <TermsContent />}
        </div>
      </div>

      <CreateGroupModal open={groupModalOpen} onOpenChange={(open) => { if (!open) handleGroupCreated(); else setGroupModalOpen(true); }} />
    </div>
  );
}

function ProfileEmbed() {
  const { user } = useAuthStore();
  const [editOpen, setEditOpen] = useState(false);

  if (!user) return null;

  const trustColors = getTrustColor(user.trustScore);
  const trustLabel = getTrustLabel(user.trustScore);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="rounded-2xl border border-border/50 bg-card shadow-lg shadow-black/10 overflow-hidden animate-slide-up">
        <div className="relative h-28 bg-gradient-to-r from-emerald-600/20 via-emerald-500/10 to-blue-600/20" />
        <div className="relative px-6 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-6">
            <ProfileAvatar name={user.name} avatarUrl={user.avatarUrl} size="xl" className="ring-4 ring-card" />
            <div className="flex-1 text-center sm:text-left sm:pb-1">
              <p className="text-xl font-bold text-foreground">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => setEditOpen(true)}>
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Account Info */}
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
          <h2 className="mb-4 text-sm font-semibold text-foreground">Account Information</h2>
          <div className="space-y-4">
            {[
              { label: "Email", value: user.email },
              { label: "Phone", value: user.phone || "Not provided" },
              { label: "Payment Handle", value: user.paymentHandle || "Not set" },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-sm font-medium text-foreground">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Score */}
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
          <h2 className="mb-4 text-sm font-semibold text-foreground">Trust Score</h2>
          <div className="flex flex-col items-center gap-4">
            <TrustScoreRing score={user.trustScore} size={120} />
            <TrustScoreBadge score={user.trustScore} />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-2 w-full rounded-full bg-secondary/80">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${trustColors.gradient} transition-all duration-1000`}
                style={{ width: `${user.trustScore}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>0</span><span>40</span><span>60</span><span>80</span><span>100</span>
            </div>
          </div>
        </div>
      </div>

      <EditProfileModal open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}

function TermsContent() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-lg font-bold text-foreground">Terms & Conditions</h1>
      <p className="mb-6 text-xs text-muted-foreground">
        Trust score policy, service rules, and privacy.
      </p>
      <TrustScorePolicyCard />
    </div>
  );
}
