"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

import { useAuth } from "@/components/auth-provider";

const navItems = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/policies", icon: "policy", label: "Policies" },
  { href: "/eligibility", icon: "fact_check", label: "Eligibility" },
  { href: "/offers", icon: "assignment_turned_in", label: "Offers" },
  { href: "/reports", icon: "analytics", label: "Reports" },
];

const topNavItems = [
  { href: "/", label: "Overview" },
  { href: "/policies", label: "Policies" },
  { href: "/eligibility", label: "Eligibility" },
  { href: "/offers", label: "Offers" },
  { href: "/reports", label: "Reports" },
];

const ROLE_LABELS: Record<string, string> = {
  platform_admin: "Platform Admin",
  tpc_super_admin: "TPC Admin",
  dept_coordinator: "Coordinator",
  approver: "Approver",
  auditor: "Auditor",
  student: "Student",
  company_recruiter: "Recruiter",
};

function roleBadge(roles: string[]) {
  const primary =
    roles.find((r) => r === "tpc_super_admin") ??
    roles.find((r) => r === "platform_admin") ??
    roles[0];
  return ROLE_LABELS[primary] ?? primary;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { principal, signOut } = useAuth();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const displayName =
    principal.email?.split("@")[0]?.replace(/[._]/g, " ") ?? "User";

  return (
    <>
      {/* Top Navigation - Desktop */}
      <header className="hidden md:flex fixed top-4 right-8 left-8 h-20 rounded-full bg-surface/80 backdrop-blur-md shadow-sm justify-between items-center px-8 max-w-[1440px] mx-auto z-40">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center font-bold text-sm">
            P
          </span>
          <span className="text-[24px] leading-[32px] tracking-[-0.01em] font-headline-lg font-black text-primary">
            PlacementOS
          </span>
        </div>
        <nav className="flex items-center gap-2 bg-surface-container-lowest rounded-full p-1 shadow-sm border border-surface-variant">
          {topNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-6 py-2 transition-all duration-200 pill-squeeze hover:scale-105 active:scale-95 rounded-full text-[14px] leading-[20px] tracking-[0.01em] font-[500] ${
                isActive(item.href)
                  ? "bg-tertiary text-on-tertiary font-bold"
                  : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <button className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors relative">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full"></span>
          </button>
          <div className="flex items-center gap-2 pl-2 border-l border-surface-variant">
            <div className="text-right hidden lg:block">
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary capitalize">
                {displayName}
              </p>
              <p className="text-[10px] text-on-surface-variant">
                {roleBadge(principal.roles)}
              </p>
            </div>
            <button
              onClick={() => signOut()}
              title={`Sign out ${principal.email ?? ""}`}
              className="w-10 h-10 rounded-full overflow-hidden border-2 border-secondary-fixed cursor-pointer bg-secondary-fixed-dim flex items-center justify-center hover:border-error transition-colors"
            >
              <span className="material-symbols-outlined text-on-secondary-fixed-variant text-xl">
                person
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-tertiary z-50 flex justify-around items-center h-16 px-4 shadow-2xl">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-1 transition-all duration-200 ${
              isActive(item.href)
                ? "text-secondary"
                : "text-on-tertiary-fixed-variant opacity-60 hover:opacity-100"
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${isActive(item.href) ? "icon-fill" : ""}`}
            >
              {item.icon}
            </span>
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Main Content */}
      <main className="pt-24 md:pt-32 pb-24 md:pb-12 px-4 md:px-8 max-w-[1440px] mx-auto min-h-screen flex flex-col">
        {children}
      </main>
    </>
  );
}
