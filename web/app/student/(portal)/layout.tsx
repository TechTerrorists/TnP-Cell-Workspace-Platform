"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth-provider";

const navItems = [
  { href: "/student", icon: "dashboard", label: "Dashboard" },
  { href: "/student/drives", icon: "work", label: "Drives" },
  { href: "/student/applications", icon: "assignment_turned_in", label: "Applications" },
  { href: "/student/offers", icon: "card_giftcard", label: "Offers" },
  { href: "/student/profile", icon: "person", label: "Profile" },
];

const topNavItems = [
  { href: "/student", label: "Overview" },
  { href: "/student/drives", label: "Drives" },
  { href: "/student/applications", label: "Applications" },
  { href: "/student/offers", label: "Offers" },
  { href: "/student/profile", label: "Profile" },
];

function displayName(email: string | null): string {
  if (!email) return "Student";
  const local = email.split("@")[0];
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { principal, signOut } = useAuth();

  const isActive = (href: string) => {
    if (href === "/student") return pathname === "/student";
    return pathname.startsWith(href);
  };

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
          <span className="ml-2 px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold uppercase tracking-wider">
            Student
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
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary">
                {displayName(principal.email)}
              </p>
              <p className="text-[10px] text-on-surface-variant">
                {principal.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              className="w-10 h-10 rounded-full overflow-hidden border-2 border-secondary-fixed cursor-pointer bg-secondary-fixed-dim flex items-center justify-center hover:bg-secondary-fixed transition-colors"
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
