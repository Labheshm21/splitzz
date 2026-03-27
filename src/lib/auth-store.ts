"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cognitoSignUp, cognitoLogin, cognitoLogout, getToken, getCurrentSession } from "./cognito";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  paymentHandle: string;
  phone: string;
  trustScore: number;
  onboardingComplete: boolean;
}

interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: string | null;

  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<{ success: boolean; needsConfirmation?: boolean; error?: string }>;
  logout: () => void;
  completeOnboarding: (data: {
    name: string;
    avatarUrl: string | null;
    paymentHandle: string;
    phone: string;
  }) => void;
  updateProfile: (data: Partial<Pick<AuthUser, "name" | "avatarUrl" | "phone" | "paymentHandle">>) => void;
  restoreSession: () => Promise<void>;
}

async function syncUserToBackend(token: string): Promise<{ userId: string }> {
  const res = await fetch(`${API_BASE}/auth/sync-user`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to sync user");
  }
  return res.json();
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      user: null,
      token: null,

      login: async (email: string, password: string) => {
        try {
          const result = await cognitoLogin(email, password);

          const { userId } = await syncUserToBackend(result.idToken);

          const user: AuthUser = {
            id: userId,
            name: result.name || email.split("@")[0],
            email: result.email,
            avatarUrl: null,
            paymentHandle: "",
            phone: "",
            trustScore: 65,
            onboardingComplete: false,
          };

          const existing = get().user;
          if (existing && existing.email === user.email) {
            user.onboardingComplete = existing.onboardingComplete;
            user.paymentHandle = existing.paymentHandle;
            user.phone = existing.phone;
            user.avatarUrl = existing.avatarUrl;
            user.name = existing.name || user.name;
          }

          set({ isAuthenticated: true, user, token: result.idToken });
          return true;
        } catch (err) {
          console.error("[auth] login failed", err);
          return false;
        }
      },

      signup: async (name: string, email: string, password: string) => {
        try {
          const { username } = await cognitoSignUp(email, password, name);
          return { success: true, needsConfirmation: true, username };
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : "Signup failed";
          console.error("[auth] signup failed", msg);
          return { success: false, error: msg };
        }
      },

      logout: () => {
        cognitoLogout();
        set({ isAuthenticated: false, user: null, token: null });
      },

      completeOnboarding: (data) => {
        set((state) => {
          if (!state.user) return state;
          return {
            user: {
              ...state.user,
              name: data.name,
              avatarUrl: data.avatarUrl,
              paymentHandle: data.paymentHandle,
              phone: data.phone,
              onboardingComplete: true,
            },
          };
        });
      },

      updateProfile: (data) => {
        set((state) => {
          if (!state.user) return state;
          return { user: { ...state.user, ...data } };
        });
      },

      restoreSession: async () => {
        try {
          const session = await getCurrentSession();
          if (!session) {
            set({ isAuthenticated: false, user: null, token: null });
            return;
          }
          const idToken = session.getIdToken().getJwtToken();
          const payload = session.getIdToken().payload;
          localStorage.setItem("token", idToken);

          const { userId } = await syncUserToBackend(idToken);

          const existing = get().user;
          const user: AuthUser = {
            id: userId,
            name: existing?.name || (payload.name as string) || "",
            email: (payload.email as string) || "",
            avatarUrl: existing?.avatarUrl ?? null,
            paymentHandle: existing?.paymentHandle || "",
            phone: existing?.phone || "",
            trustScore: existing?.trustScore ?? 65,
            onboardingComplete: existing?.onboardingComplete ?? false,
          };

          set({ isAuthenticated: true, user, token: idToken });
        } catch {
          set({ isAuthenticated: false, user: null, token: null });
        }
      },
    }),
    {
      name: "trustsplit-auth",
      version: 3,
    }
  )
);
