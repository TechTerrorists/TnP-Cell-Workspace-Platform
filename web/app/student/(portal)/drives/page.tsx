"use client";

import { useState } from "react";

const tierStyles: Record<string, string> = {
  "Super Dream": "bg-yellow-500/10 text-yellow-600",
  Dream: "bg-purple-500/10 text-purple-600",
  Core: "bg-green-500/10 text-green-600",
  Mass: "bg-blue-500/10 text-blue-600",
};

const drives = [
  {
    company: "Google",
    initial: "G",
    logoBg: "bg-blue-50 text-blue-600",
    role: "Software Engineer",
    ctc: "₹45 LPA",
    tier: "Super Dream",
    date: "Aug 28, 2026",
    deadline: "Closes in 3 days",
    eligible: true,
    location: "On Campus · Round 1 Online",
  },
  {
    company: "NVIDIA",
    initial: "N",
    logoBg: "bg-green-50 text-green-600",
    role: "GPU Architect Intern → FTE",
    ctc: "₹32 LPA",
    tier: "Dream",
    date: "Sep 02, 2026",
    deadline: "Registration open",
    eligible: true,
    location: "Main Auditorium",
  },
  {
    company: "Amazon",
    initial: "a",
    logoBg: "bg-black text-white",
    role: "SDE Intern",
    ctc: "₹28 LPA",
    tier: "Dream",
    date: "Sep 05, 2026",
    deadline: "Opens Aug 26",
    eligible: false,
    reason: "Registration opens in 4 days",
    locked: true,
  },
  {
    company: "Infosys",
    initial: "I",
    logoBg: "bg-indigo-50 text-indigo-600",
    role: "Systems Engineer",
    ctc: "₹4.5 LPA",
    tier: "Mass",
    date: "Aug 24, 2026",
    deadline: "Closes tomorrow",
    eligible: false,
    reason: "CGPA below 7.0 threshold (Yours: 8.2 ✓)",
  },
  {
    company: "Adobe",
    initial: "A",
    logoBg: "bg-red-50 text-red-600",
    role: "Member of Technical Staff - I",
    ctc: "₹38 LPA",
    tier: "Super Dream",
    date: "Sep 08, 2026",
    deadline: "Registration open",
    eligible: true,
    location: "Hybrid · PPT On Campus",
  },
  {
    company: "TCS Digital",
    initial: "T",
    logoBg: "bg-purple-50 text-purple-600",
    role: "Digital Cadre",
    ctc: "₹7.5 LPA",
    tier: "Core",
    date: "Aug 20, 2026",
    eligible: true,
    registered: true,
    location: "On Campus · Completed PPT",
  },
];

export default function StudentDrivesPage() {
  const [filter, setFilter] = useState("All");
  const filters = ["All", "Eligible", "Mass", "Core", "Dream", "Super Dream"];

  const visible =
    filter === "All"
      ? drives
      : filter === "Eligible"
        ? drives.filter((d) => d.eligible)
        : drives.filter((d) => d.tier === filter);

  return (
    <div className="flex flex-col flex-grow">
      {/* Header */}
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
            Placement Drives
          </h1>
          <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
            Browse and register for companies visiting campus this season.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">
            search
          </span>
          <input
            type="text"
            placeholder="Search companies or roles..."
            className="w-full bg-surface-container-lowest border border-surface-variant rounded-full pl-11 pr-4 py-2.5 text-[14px] font-label-md text-on-surface placeholder:text-outline-variant focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all shadow-sm"
          />
        </div>
      </header>

      {/* Filter Chips */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-[13px] font-[500] font-label-md whitespace-nowrap transition-all active:scale-95 pill-squeeze ${
              filter === f
                ? "bg-primary text-on-primary font-bold"
                : "bg-surface-container-lowest border border-surface-variant text-on-surface-variant hover:bg-surface-container-high hover:text-primary"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Drives Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-grow">
        {visible.map((drive) => (
          <div
            key={drive.company + drive.role}
            className={`rounded-[24px] p-6 relative overflow-hidden transition-all ${
              drive.eligible
                ? "bg-surface-container-lowest ambient-shadow border border-outline-variant/20 hover:border-secondary-fixed"
                : "bg-surface-container-lowest ambient-shadow border border-outline-variant/20"
            }`}
          >
            {drive.locked && (
              <div className="absolute inset-0 bg-surface/60 backdrop-blur-[1px] z-10 rounded-[24px]"></div>
            )}
            {/* Top row */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-full ${drive.logoBg} flex items-center justify-center font-black text-lg`}
                >
                  {drive.initial}
                </div>
                <div>
                  <h3 className="text-[16px] leading-[24px] font-headline-lg font-bold text-primary">
                    {drive.company}
                  </h3>
                  <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant">
                    {drive.role}
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-semibold ${tierStyles[drive.tier]}`}
              >
                {drive.tier}
              </span>
            </div>

            {/* Meta row */}
            <div className="grid grid-cols-3 gap-2 bg-surface-container-low rounded-2xl p-3 mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">
                  CTC
                </p>
                <p className="text-[14px] font-headline-lg font-bold text-primary">
                  {drive.ctc}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">
                  Drive Date
                </p>
                <p className="text-[14px] font-headline-lg font-bold text-primary">
                  {drive.date.split(",")[0]}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">
                  Deadline
                </p>
                <p
                  className={`text-[12px] font-label-md font-medium mt-1 ${
                    drive.deadline &&
                    (drive.deadline.includes("tomorrow") ||
                      drive.deadline.includes("days"))
                      ? "text-error"
                      : "text-secondary"
                  }`}
                >
                  {drive.deadline ?? "—"}
                </p>
              </div>
            </div>

            {/* Eligibility / Action row */}
            <div className="relative z-20 flex items-center justify-between">
              {drive.eligible ? (
                <>
                  <span className="inline-flex items-center gap-1 text-[12px] leading-[16px] font-[600] font-label-sm text-secondary">
                    <span className="material-symbols-outlined text-base icon-fill">
                      check_circle
                    </span>
                    You&apos;re Eligible
                  </span>
                  {drive.registered ? (
                    <button
                      disabled
                      className="bg-surface-container-high text-on-surface-variant px-5 py-2.5 rounded-full text-[13px] font-[600] font-label-md cursor-default flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-base">
                        task_alt
                      </span>
                      Registered
                    </button>
                  ) : (
                    <button className="bg-primary text-on-primary px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:opacity-90 active:scale-95 transition-all pill-squeeze">
                      Register Now
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 text-[12px] leading-[16px] font-[600] font-label-sm text-error">
                    <span className="material-symbols-outlined text-base">
                      block
                    </span>
                    Not Eligible
                  </span>
                  <span className="text-[11px] text-on-surface-variant bg-surface-container px-3 py-1 rounded-full">
                    {drive.reason}
                  </span>
                </>
              )}
            </div>

            <p className="relative z-20 mt-3 text-[11px] text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">
                location_on
              </span>
              {drive.location ?? "Details announced soon"}
            </p>
          </div>
        ))}
      </div>

      {/* Empty state guard */}
      {visible.length === 0 && (
        <div className="flex-grow flex flex-col items-center justify-center py-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">
            inbox
          </span>
          <h3 className="text-[18px] font-headline-lg font-bold text-primary mb-1">
            No drives found
          </h3>
          <p className="text-[14px] font-body-md text-on-surface-variant">
            Check back soon — new drives are announced regularly.
          </p>
        </div>
      )}
    </div>
  );
}
