"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Navbar } from "@/components/auth/Navbar";
import { ProfileAvatar } from "@/components/auth/ProfileAvatar";
import { TrustScoreBadge, TrustScoreRing, getTrustLabel, getTrustColor } from "@/components/auth/TrustScoreBadge";
import { EditProfileModal } from "@/components/auth/EditProfileModal";
import { Button } from "@/components/ui/button";
import {
  Mail,
  Phone,
  CreditCard,
  Shield,
  Award,
  Edit3,
  Calendar,
  Star,
} from "lucide-react";

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}

function ProfileContent() {
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("edit") === "true") {
      setEditOpen(true);
    }
  }, [searchParams]);

  if (!user) return null;

  const trustColors = getTrustColor(user.trustScore);
  const trustLabel = getTrustLabel(user.trustScore);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Profile Header */}
        <div className="rounded-2xl border border-border/50 bg-card shadow-lg shadow-black/10 overflow-hidden animate-slide-up">
          <div className="relative h-32 bg-gradient-to-r from-emerald-600/20 via-emerald-500/10 to-blue-600/20">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 to-transparent" />
          </div>
          <div className="relative px-6 pb-6 sm:px-8">
            <div className="-mt-12 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-6">
              <ProfileAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="xl"
                className="ring-4 ring-card"
              />
              <div className="flex-1 text-center sm:text-left sm:pb-1">
                <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => setEditOpen(true)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Account Info */}
          <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/15">
                <Mail className="h-3.5 w-3.5 text-blue-400" />
              </div>
              Account Information
            </h2>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm font-medium text-foreground">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="text-sm font-medium text-foreground">
                    {user.phone || "Not provided"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Payment Handle</p>
                  <p className="text-sm font-medium text-foreground">
                    {user.paymentHandle || "Not set"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Member Since</p>
                  <p className="text-sm font-medium text-foreground">March 2026</p>
                </div>
              </div>
            </div>
          </div>

          {/* Trust Score Section */}
          <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15">
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              Trust Score
            </h2>

            <div className="flex flex-col items-center gap-4">
              <TrustScoreRing score={user.trustScore} size={130} />
              <TrustScoreBadge score={user.trustScore} size="lg" />
            </div>

            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Score Range</span>
                <span className="text-foreground">0 – 100</span>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary/80">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${trustColors.gradient} transition-all duration-1000`}
                  style={{ width: `${user.trustScore}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>0</span>
                <span>40</span>
                <span>60</span>
                <span>80</span>
                <span>100</span>
              </div>
            </div>
          </div>

          {/* Badge / Status Section */}
          <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up md:col-span-2">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15">
                <Award className="h-3.5 w-3.5 text-amber-400" />
              </div>
              Badges & Status
            </h2>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <BadgeCard
                icon={<Shield className="h-5 w-5" />}
                label={trustLabel}
                sublabel="Trust Level"
                colorClass={trustColors.text}
                bgClass={trustColors.bg}
              />
              <BadgeCard
                icon={<Star className="h-5 w-5" />}
                label="Verified"
                sublabel="Account Status"
                colorClass="text-blue-400"
                bgClass="bg-blue-500/15"
              />
              <BadgeCard
                icon={<Award className="h-5 w-5" />}
                label="On Time"
                sublabel="Payment Record"
                colorClass="text-emerald-400"
                bgClass="bg-emerald-500/15"
              />
              <BadgeCard
                icon={<Star className="h-5 w-5" />}
                label="Active"
                sublabel="Member Status"
                colorClass="text-purple-400"
                bgClass="bg-purple-500/15"
              />
            </div>
          </div>
        </div>
      </main>

      <EditProfileModal open={editOpen} onOpenChange={setEditOpen} />
    </div>
  );
}

function BadgeCard({
  icon,
  label,
  sublabel,
  colorClass,
  bgClass,
}: {
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  colorClass: string;
  bgClass: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-border/50 bg-secondary/20 p-4 text-center transition-colors hover:bg-secondary/40">
      <div className={`flex h-10 w-10 items-center justify-center rounded-full ${bgClass} ${colorClass}`}>
        {icon}
      </div>
      <div>
        <p className={`text-sm font-semibold ${colorClass}`}>{label}</p>
        <p className="text-xs text-muted-foreground">{sublabel}</p>
      </div>
    </div>
  );
}
