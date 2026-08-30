import { redirect } from "next/navigation";

import { AccessDenied } from "@/components/access-denied";
import { AuthProvider } from "@/components/auth-provider";
import { DashboardShell } from "@/components/dashboard-shell";
import type { Principal } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";
import { fetchPrincipal } from "@/lib/principal";

const STAFF_ROLES = [
  "platform_admin",
  "tpc_super_admin",
  "dept_coordinator",
  "approver",
  "auditor",
];

function isStaff(principal: Principal) {
  return principal.roles.some((role) => STAFF_ROLES.includes(role));
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Authoritative server-side guard — the proxy is only the optimistic gate.
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/login");
  }

  const session = (await supabase.auth.getSession()).data.session;
  const { principal, errorCode, errorMessage } = await fetchPrincipal(
    session?.access_token
  );

  if (!principal) {
    return <AccessDenied errorCode={errorCode} errorMessage={errorMessage} />;
  }

  if (!isStaff(principal)) {
    if (principal.roles.includes("student")) {
      redirect("/student");
    }
    if (principal.roles.includes("company_recruiter")) {
      redirect("/recruiter");
    }
    return (
      <AccessDenied
        errorMessage="No portal available for your role. Please contact your T&P Cell."
      />
    );
  }

  return (
    <AuthProvider principal={principal}>
      <DashboardShell>{children}</DashboardShell>
    </AuthProvider>
  );
}
