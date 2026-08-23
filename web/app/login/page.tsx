"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setError(
          error.message === "Invalid login credentials"
            ? "Incorrect email or password."
            : error.message
        );
        return;
      }
      const next =
        new URLSearchParams(window.location.search).get("next") ?? "/";
      router.replace(next);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "azure") {
    setError(null);
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(`${provider} sign-in is not configured yet.`);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Hero Panel - Desktop Only */}
      <div className="hidden lg:flex w-1/2 bg-tertiary text-on-tertiary relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-secondary-fixed rounded-full blur-[120px] opacity-20 pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-secondary-fixed rounded-full blur-[140px] opacity-10 pointer-events-none"></div>

        <div className="relative z-10 flex items-center gap-2">
          <span className="w-10 h-10 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center font-bold">
            P
          </span>
          <span className="text-[28px] leading-[36px] tracking-[-0.01em] font-headline-lg font-black text-on-primary">
            PlacementOS
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-on-primary mb-6">
            Your placement journey,
            <span className="block text-secondary-fixed font-[600] font-headline-lg">
              all in one place.
            </span>
          </h1>
          <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-primary-fixed-variant">
            Track drives, register in one click, and manage your offers — from
            registration day to offer letter.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { value: "42", label: "Active Drives" },
            { value: "84%", label: "Placement Rate" },
            { value: "₹64L", label: "Highest CTC" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-primary-container/60 border border-tertiary-fixed-dim/10 rounded-3xl p-5 backdrop-blur-sm"
            >
              <p className="text-[32px] leading-[40px] font-[600] font-headline-lg text-secondary-fixed">
                {stat.value}
              </p>
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-primary-fixed-variant uppercase tracking-wider mt-1">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 relative">
        <div className="absolute top-6 left-6 lg:hidden flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center font-bold text-sm">
            P
          </span>
          <span className="text-[20px] font-headline-lg font-black text-primary">
            PlacementOS
          </span>
        </div>

        <div className="w-full max-w-md mt-14 lg:mt-0">
          <div className="mb-8">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold uppercase tracking-widest mb-4">
              <span className="material-symbols-outlined text-[14px]">
                school
              </span>
              Institution Portal
            </span>
            <h2 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
              Welcome back
            </h2>
            <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
              Sign in with your official institution email.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-2xl bg-error-container/60 border border-error/30 px-4 py-3 text-[13px] leading-[20px] font-body-md text-on-error-container">
              <span className="material-symbols-outlined text-[18px] mt-0.5">
                error
              </span>
              {error}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="email"
                className="block text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-2"
              >
                Institutional Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">
                  mail
                </span>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@ipu.ac.in"
                  autoComplete="email"
                  className="w-full bg-surface-container-lowest border border-surface-variant rounded-2xl pl-12 pr-4 py-3.5 text-[16px] leading-[24px] font-body-md text-on-surface placeholder:text-outline-variant focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all shadow-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label
                  htmlFor="password"
                  className="block text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant"
                >
                  Password
                </label>
                <a
                  href="#"
                  className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary hover:text-secondary transition-colors"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">
                  lock
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-surface-container-lowest border border-surface-variant rounded-2xl pl-12 pr-12 py-3.5 text-[16px] leading-[24px] font-body-md text-on-surface placeholder:text-outline-variant focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-xl">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-secondary-fixed text-on-secondary-fixed py-4 rounded-full text-[16px] leading-[24px] font-[600] font-headline-lg hover:bg-secondary-fixed-dim active:scale-[0.98] transition-all pill-squeeze shadow-[0_8px_24px_rgba(183,246,79,0.4)] disabled:opacity-60 disabled:pointer-events-none"
            >
              {loading ? "Signing In…" : "Sign In"}
            </button>
          </form>

          <div className="flex items-center gap-4 my-8">
            <div className="flex-grow h-px bg-surface-container-high"></div>
            <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant uppercase tracking-wider">
              or continue with
            </span>
            <div className="flex-grow h-px bg-surface-container-high"></div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              className="flex items-center justify-center gap-2 py-3.5 rounded-full border border-surface-variant bg-surface-container-lowest hover:bg-surface-container-low transition-colors text-[14px] font-[500] font-label-md text-on-surface"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Google
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("azure")}
              className="flex items-center justify-center gap-2 py-3.5 rounded-full border border-surface-variant bg-surface-container-lowest hover:bg-surface-container-low transition-colors text-[14px] font-[500] font-label-md text-on-surface"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
                <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
                <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
                <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
              </svg>
              Microsoft
            </button>
          </div>

          <p className="mt-8 text-center text-[14px] leading-[20px] font-body-md text-on-surface-variant">
            Not yet registered?{" "}
            <a
              href="#"
              className="font-[600] font-label-md text-primary underline decoration-secondary-fixed decoration-2 underline-offset-2 hover:text-secondary transition-colors"
            >
              Contact your T&amp;P Cell
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
