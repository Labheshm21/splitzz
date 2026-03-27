"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, CreditCard, ArrowRight, Camera, Check } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { AuthInput } from "@/components/auth/AuthInput";
import { ProfileAvatar } from "@/components/auth/ProfileAvatar";
import { Button } from "@/components/ui/button";

const steps = [
  { id: 1, label: "Personal", icon: User },
  { id: 2, label: "Payment", icon: CreditCard },
  { id: 3, label: "Review", icon: Check },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isAuthenticated, completeOnboarding } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [paymentHandle, setPaymentHandle] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (user?.onboardingComplete) {
      router.replace("/dashboard");
      return;
    }
    if (user) {
      setName(user.name);
      setAvatarUrl(user.avatarUrl);
      setPaymentHandle(user.paymentHandle);
      setPhone(user.phone);
    }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || !user) return null;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatarUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleComplete = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    completeOnboarding({ name, avatarUrl, paymentHandle, phone });
    setSaving(false);
    router.push("/dashboard");
  };

  const canProceedStep1 = name.trim().length > 0;
  const canProceedStep2 = paymentHandle.trim().length > 0;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
      </div>

      <div className="w-full max-w-lg animate-slide-up">
        {/* Progress indicator */}
        <div className="mb-8 flex items-center justify-center gap-2">
          {steps.map((s, i) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <div key={s.id} className="flex items-center gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                    isDone
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                {i < steps.length - 1 && (
                  <div
                    className={`h-0.5 w-12 rounded-full transition-colors ${
                      isDone ? "bg-emerald-500" : "bg-border"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-border/50 bg-card p-8 shadow-2xl shadow-black/20">
          {/* Step 1: Personal */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center">
                <h2 className="text-xl font-bold text-foreground">Set up your profile</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Let&apos;s personalize your TrustSplit experience
                </p>
              </div>

              <div className="flex justify-center">
                <div className="relative">
                  <ProfileAvatar name={name || "U"} avatarUrl={avatarUrl} size="xl" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-110 cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>
              </div>

              <AuthInput
                id="onboard-name"
                label="Full Name"
                value={name}
                onChange={setName}
                placeholder="Your full name"
              />

              <Button
                size="lg"
                className="w-full"
                onClick={() => setStep(2)}
                disabled={!canProceedStep1}
              >
                <span className="flex items-center gap-2">
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Button>
            </div>
          )}

          {/* Step 2: Payment */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center">
                <h2 className="text-xl font-bold text-foreground">Payment details</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  How should others settle up with you?
                </p>
              </div>

              <AuthInput
                id="onboard-payment"
                label="Payment Handle / UPI / Username"
                value={paymentHandle}
                onChange={setPaymentHandle}
                placeholder="@username or UPI ID"
              />

              <AuthInput
                id="onboard-phone"
                label="Phone Number (optional)"
                type="tel"
                value={phone}
                onChange={setPhone}
                placeholder="+1 555-0100"
              />

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep(1)}
                >
                  Back
                </Button>
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep(3)}
                  disabled={!canProceedStep2}
                >
                  <span className="flex items-center gap-2">
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center">
                <h2 className="text-xl font-bold text-foreground">You&apos;re all set!</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Review your profile before getting started
                </p>
              </div>

              <div className="flex flex-col items-center gap-3">
                <ProfileAvatar name={name} avatarUrl={avatarUrl} size="xl" />
                <div className="text-center">
                  <p className="text-lg font-semibold text-foreground">{name}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-border/50 bg-secondary/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Payment Handle</span>
                  <span className="text-sm font-medium text-foreground">{paymentHandle}</span>
                </div>
                {phone && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Phone</span>
                    <span className="text-sm font-medium text-foreground">{phone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Trust Score</span>
                  <span className="text-sm font-medium text-emerald-400">65 - Good</span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => setStep(2)}
                >
                  Back
                </Button>
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={handleComplete}
                  disabled={saving}
                >
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Setting up...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Get Started
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
