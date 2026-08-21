"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", icon: "dashboard", label: "Dashboard" },
  { href: "/eligibility", icon: "fact_check", label: "Eligibility" },
  { href: "/offers", icon: "assignment_turned_in", label: "Offers" },
  { href: "/reports", icon: "analytics", label: "Reports" },
];

const topNavItems = [
  { href: "/", label: "Overview" },
  { href: "/eligibility", label: "Eligibility" },
  { href: "/offers", label: "Offers" },
  { href: "/reports", label: "Reports" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Sidebar - Desktop */}
      <nav className="hidden md:flex fixed left-0 top-0 h-full w-20 flex-col items-center py-8 bg-tertiary shadow-xl z-50 space-y-6">
        <div className="mb-8">
          <span className="material-symbols-outlined text-[28px] font-black text-on-tertiary">
            school
          </span>
        </div>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex items-center justify-center w-12 h-12 transition-all duration-300 scale-105 active:scale-95 ${
              isActive(item.href)
                ? "rounded-xl bg-secondary text-on-secondary after:content-[''] after:absolute after:left-[-16px] after:w-1 after:h-8 after:bg-secondary after:rounded-r-full"
                : "text-on-tertiary-fixed-variant opacity-60 hover:opacity-100 hover:text-secondary"
            }`}
            title={item.label}
          >
            <span
              className={`material-symbols-outlined ${isActive(item.href) ? "icon-fill" : ""}`}
            >
              {item.icon}
            </span>
          </Link>
        ))}
        <div className="flex-grow"></div>
        <Link
          href="#"
          className="flex items-center justify-center w-12 h-12 text-on-tertiary-fixed-variant opacity-60 hover:opacity-100 hover:text-secondary transition-all duration-300 scale-105 active:scale-95"
          title="Settings"
        >
          <span className="material-symbols-outlined">settings</span>
        </Link>
      </nav>

      {/* Top Navigation - Desktop */}
      <header className="hidden md:flex fixed top-4 right-8 left-28 h-20 rounded-full bg-surface/80 backdrop-blur-md shadow-sm justify-between items-center px-8 max-w-[1440px] mx-auto z-40">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center font-bold text-sm">
            P
          </span>
          <span className="text-[24px] font-[600] leading-[32px] tracking-[-0.01em] font-headline-lg font-black text-primary">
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
          <button className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors">
            <span className="material-symbols-outlined">calendar_month</span>
          </button>
          <button className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors relative">
            <span className="material-symbols-outlined">notifications</span>
            <span className="absolute top-2 right-2 w-2 h-2 bg-secondary-fixed rounded-full"></span>
          </button>
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-surface-container-high ml-2 cursor-pointer bg-surface-container-high flex items-center justify-center">
            <span className="material-symbols-outlined text-on-surface-variant text-xl">
              person
            </span>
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
      <main className="md:ml-28 pt-24 md:pt-32 pb-24 md:pb-12 px-4 md:px-8 max-w-[1440px] mx-auto min-h-screen flex flex-col">
        {children}
      </main>
    </>
  );
}
