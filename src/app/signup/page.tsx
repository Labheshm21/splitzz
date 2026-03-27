"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Wallet, ArrowRight, Check, Mail } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { AuthCard, AuthCardHeader, AuthCardFooter } from "@/components/auth/AuthCard";
import { AuthInput } from "@/components/auth/AuthInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { CognitoUser, type CognitoUserSession } from "amazon-cognito-identity-js";
import { userPool } from "@/lib/cognito";

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function SignupPage() {
  const router = useRouter();
  const { signup, login, isAuthenticated, user } = useAuthStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState("");
  const [loading, setLoading] = useState(false);

  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [confirmCode, setConfirmCode] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [cognitoUsername, setCognitoUsername] = useState("");

  if (isAuthenticated && user) {
    if (!user.onboardingComplete) {
      router.replace("/onboarding");
    } else {
      router.replace("/dashboard");
    }
    return null;
  }

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!name.trim()) errs.name = "Full name is required";
    if (!email.trim()) errs.email = "Email is required";
    else if (!validateEmail(email)) errs.email = "Enter a valid email address";
    if (!password) errs.password = "Password is required";
    else if (password.length < 8) errs.password = "Password must be at least 8 characters";
    if (!confirmPassword) errs.confirmPassword = "Please confirm your password";
    else if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError("");

    if (!validate()) return;

    setLoading(true);
    const result = await signup(name, email, password);
    setLoading(false);

    if (!result.success) {
      setGlobalError(result.error || "Signup failed");
      return;
    }

    if (result.needsConfirmation) {
      setCognitoUsername(result.username || "");
      setNeedsConfirmation(true);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError("");

    if (!confirmCode.trim()) {
      setGlobalError("Please enter the verification code");
      return;
    }

    setConfirming(true);

    const cognitoUser = new CognitoUser({ Username: cognitoUsername, Pool: userPool });

    cognitoUser.confirmRegistration(confirmCode.trim(), true, async (err) => {
      if (err) {
        setConfirming(false);
        setGlobalError(err.message || "Verification failed");
        return;
      }

      console.log("[cognito] email confirmed, logging in...");
      const success = await login(email, password);
      setConfirming(false);

      if (success) {
        router.push("/onboarding");
      } else {
        setGlobalError("Account verified! Please go to login.");
        setTimeout(() => router.push("/login"), 2000);
      }
    });
  };

  const handleResendCode = () => {
    const cognitoUser = new CognitoUser({ Username: cognitoUsername, Pool: userPool });
    cognitoUser.resendConfirmationCode((err) => {
      if (err) {
        setGlobalError(err.message || "Failed to resend code");
      } else {
        setGlobalError("");
      }
    });
  };

  const passwordStrength = password.length === 0 ? 0 : password.length < 8 ? 1 : password.length < 12 ? 2 : 3;
  const strengthLabels = ["", "Weak", "Good", "Strong"];
  const strengthColors = ["", "bg-red-500", "bg-amber-500", "bg-emerald-500"];

  if (needsConfirmation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
        </div>

        <AuthCard>
          <AuthCardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/25">
              <Mail className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Verify your email</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              We sent a verification code to <span className="font-medium text-foreground">{email}</span>
            </p>
          </AuthCardHeader>

          <form onSubmit={handleConfirm} className="space-y-4">
            <AuthInput
              id="confirm-code"
              label="Verification Code"
              value={confirmCode}
              onChange={setConfirmCode}
              placeholder="Enter 6-digit code"
            />

            {globalError && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-400 animate-in">
                {globalError}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={confirming}>
              {confirming ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Verifying...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Verify & Continue
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={handleResendCode}
              className="text-sm text-primary hover:text-primary/80 transition-colors cursor-pointer"
            >
              Resend verification code
            </button>
          </div>
        </AuthCard>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
      </div>

      <AuthCard>
        <AuthCardHeader>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/25">
            <Wallet className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Create your account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Join TrustSplit and start splitting expenses with trust
          </p>
        </AuthCardHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthInput
            id="signup-name"
            label="Full Name"
            value={name}
            onChange={(v) => { setName(v); setErrors((e) => ({ ...e, name: "" })); }}
            placeholder="John Doe"
            error={errors.name}
          />

          <AuthInput
            id="signup-email"
            label="Email"
            type="email"
            value={email}
            onChange={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
            placeholder="you@example.com"
            error={errors.email}
          />

          <div>
            <PasswordInput
              id="signup-password"
              label="Password"
              value={password}
              onChange={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
              placeholder="Min 8 characters"
              error={errors.password}
            />
            {password.length > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex flex-1 gap-1">
                  {[1, 2, 3].map((level) => (
                    <div
                      key={level}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        passwordStrength >= level ? strengthColors[passwordStrength] : "bg-border"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{strengthLabels[passwordStrength]}</span>
              </div>
            )}
          </div>

          <PasswordInput
            id="signup-confirm"
            label="Confirm Password"
            value={confirmPassword}
            onChange={(v) => { setConfirmPassword(v); setErrors((e) => ({ ...e, confirmPassword: "" })); }}
            placeholder="Repeat your password"
            error={errors.confirmPassword}
          />

          {globalError && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-400 animate-in">
              {globalError}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Creating account...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Create Account
                <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </Button>
        </form>

        <div className="mt-6 space-y-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>Start with a trust score of 65</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>Split expenses fairly with friends</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>Build your financial reputation</span>
          </div>
        </div>

        <AuthCardFooter>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:text-primary/80 transition-colors"
          >
            Sign in
          </Link>
        </AuthCardFooter>
      </AuthCard>
    </div>
  );
}
