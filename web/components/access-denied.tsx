"use client";

import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

const MESSAGES: Record<string, { title: string; body: string; icon: string }> = {
  AUTH_NO_MEMBERSHIP: {
    title: "Account not registered",
    body: "You're signed in, but this account isn't registered at the institution yet. Contact your T&P Cell to get set up.",
    icon: "person_off",
  },
  AUTH_EMAIL_DOMAIN_NOT_ALLOWED: {
    title: "Official email required",
    body: "Access is restricted to official institution email addresses. Sign in again using your college-issued account.",
    icon: "alternate_email",
  },
  AUTH_EMAIL_ROLE_MISMATCH: {
    title: "Email and role don't match",
    body: "Your email domain isn't permitted for the roles assigned to your account. Contact your T&P Cell to resolve this.",
    icon: "wrong_location",
  },
  NETWORK_ERROR: {
    title: "Can't reach the server",
    body: "The PlacementOS API is not responding. It may be offline — try again shortly.",
    icon: "cloud_off",
  },
};

export function AccessDenied({
  errorCode,
  errorMessage,
}: {
  errorCode?: string;
  errorMessage?: string;
}) {
  const router = useRouter();
  const fallback = {
    title: "Access denied",
    body: errorMessage ?? "You don't have permission to view this page.",
    icon: "lock",
  };
  const msg = (errorCode && MESSAGES[errorCode]) || fallback;

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-surface-container-lowest ambient-shadow rounded-[28px] border border-outline-variant/20 p-10 max-w-md w-full text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-error-container text-on-error-container flex items-center justify-center mb-6">
          <span className="material-symbols-outlined text-[32px]">
            {msg.icon}
          </span>
        </div>
        <h1 className="text-[24px] leading-[32px] font-[600] font-headline-lg text-primary mb-3">
          {msg.title}
        </h1>
        <p className="text-[14px] leading-[20px] font-body-md text-on-surface-variant mb-8">
          {msg.body}
        </p>
        {errorCode && (
          <p className="text-[11px] font-label-sm uppercase tracking-wider text-outline-variant mb-6">
            Error code: {errorCode}
          </p>
        )}
        <button
          onClick={handleSignOut}
          className="w-full bg-primary text-on-primary py-3.5 rounded-full text-[14px] font-[600] font-label-md hover:opacity-90 active:scale-[0.98] transition-all pill-squeeze"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
