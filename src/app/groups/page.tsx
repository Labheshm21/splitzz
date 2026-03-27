"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createGroup, getGroups, type Group } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wallet, Plus, ArrowRight, Loader2, Users, Calendar } from "lucide-react";
import Link from "next/link";

export default function GroupsPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [groups, setGroups] = useState<Group[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [groupsError, setGroupsError] = useState("");

  const fetchGroups = async () => {
    setLoadingGroups(true);
    setGroupsError("");
    try {
      const data = await getGroups();
      setGroups(data);
    } catch (err) {
      setGroupsError(err instanceof Error ? err.message : "Failed to load groups");
    } finally {
      setLoadingGroups(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setError("");
    setLoading(true);
    try {
      await createGroup(name.trim());
      setName("");
      await fetchGroups();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2.5 px-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20">
              <Wallet className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-bold text-foreground tracking-tight">TrustSplit</span>
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium text-foreground">Groups</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 space-y-6">
        {/* Create Group */}
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
          <h1 className="text-lg font-bold text-foreground mb-1">Create a Group</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Start a new expense-sharing group with your friends
          </p>

          <form onSubmit={handleCreate} className="flex gap-3">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Group name (e.g. Apartment 4B)"
              className="h-11 flex-1 bg-secondary/50 border-border/50"
              disabled={loading}
            />
            <Button type="submit" size="lg" disabled={loading || !name.trim()} className="gap-2">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Create
            </Button>
          </form>

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-400">
              {error}
            </div>
          )}
        </div>

        {/* Groups List */}
        <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15">
                <Users className="h-4 w-4 text-blue-400" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">Your Groups</h2>
            </div>
            <span className="text-xs text-muted-foreground">{groups.length} group{groups.length !== 1 ? "s" : ""}</span>
          </div>

          {loadingGroups ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : groupsError ? (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-400">
              {groupsError}
            </div>
          ) : groups.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="mx-auto h-10 w-10 text-muted-foreground/30" />
              <p className="mt-3 text-sm text-muted-foreground">No groups yet. Create one above!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {groups.map((group) => (
                <button
                  key={group.id}
                  onClick={() => router.push(`/groups/${group.id}`)}
                  className="flex w-full items-center justify-between rounded-xl border border-border/50 bg-secondary/20 px-4 py-3.5 text-left transition-all hover:bg-secondary/40 hover:border-primary/30 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                      {group.name}
                    </p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {group.member_count} member{Number(group.member_count) !== 1 ? "s" : ""}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(group.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
