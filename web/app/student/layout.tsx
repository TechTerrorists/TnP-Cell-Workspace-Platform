import { redirect } from "next/navigation";

import { AccessDenied } from "@/components/access-denied";
import { AuthProvider } from "@/components/auth-provider";
import { EligibilityStoreProvider } from "@/components/eligibility-store";
import { createClient } from "@/lib/supabase/server";
import { fetchPrincipal } from "@/lib/principal";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  if (!principal.roles.includes("student")) {
    redirect("/");
  }

  return (
    <AuthProvider principal={principal}>
      <EligibilityStoreProvider>{children}</EligibilityStoreProvider>
    </AuthProvider>
  );
}
