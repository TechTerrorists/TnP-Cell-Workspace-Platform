"use client";

import { useState } from "react";

type Status = "Applied" | "Shortlisted" | "Interview" | "Offer" | "Rejected";

const statusStyles: Record<Status, string> = {
  Applied: "bg-blue-500/10 text-blue-600",
  Shortlisted: "bg-green-500/10 text-green-600",
  Interview: "bg-orange-500/10 text-orange-600",
  Offer: "bg-purple-500/10 text-purple-600",
  Rejected: "bg-surface-container-highest text-on-surface-variant",
};

const stages = ["Registered", "Eligibility", "Shortlisted", "Interview", "Offer"];

const applications = [
  {
    company: "TCS Digital",
    initial: "T",
    logoBg: "bg-purple-50 text-purple-600",
    role: "Digital Cadre",
    ctc: "₹7.5 LPA",
    appliedOn: "Aug 12, 2026",
    status: "Offer" as Status,
    currentStage: 4,
    note: "Response due in 48 hours — accept or decline now.",
    urgent: true,
    timelineDetail:
      "Offer letter issued. CTC ₹7.5 LPA · Core tier. Accept to lock.",
  },
  {
    company: "Google",
    initial: "G",
    logoBg: "bg-blue-50 text-blue-600",
    role: "Software Engineer",
    ctc: "₹45 LPA",
    appliedOn: "Aug 15, 2026",
    status: "Interview" as Status,
    currentStage: 3,
    timelineDetail: "Technical Round 1 on Aug 27, 10:00 AM — CSE Lab 2.",
  },
  {
    company: "NVIDIA",
    initial: "N",
    logoBg: "bg-green-50 text-green-600",
    role: "GPU Architect Intern → FTE",
    ctc: "₹32 LPA",
    appliedOn: "Aug 18, 2026",
    status: "Shortlisted" as Status,
    currentStage: 2,
    timelineDetail: "Resume shortlisted. Pre-placement talk on Aug 30.",
  },
  {
    company: "Wipro",
    initial: "W",
    logoBg: "bg-indigo-50 text-indigo-600",
    role: "Project Engineer",
    ctc: "₹3.5 LPA",
    appliedOn: "Jul 28, 2026",
    status: "Rejected" as Status,
    currentStage: 1,
    timelineDetail: "Not selected after online assessment. Better luck next drive!",
  },
];

export default function StudentApplicationsPage() {
  const [tab, setTab] = useState<"All" | "Active" | "Offers" | "Rejected">(
    "All"
  );
  const [expanded, setExpanded] = useState<string | null>("TCS Digital");

  const visible = applications.filter((a) => {
    if (tab === "All") return true;
    if (tab === "Active")
      return ["Applied", "Shortlisted", "Interview"].includes(a.status);
    if (tab === "Offers") return a.status === "Offer";
    return a.status === "Rejected";
  });

  return (
    <div className="flex flex-col flex-grow">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
          My Applications
        </h1>
        <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
          Track the progress of every drive you&apos;ve registered for.
        </p>
      </header>

      {/* Tabs */}
      <div className="inline-flex self-start items-center gap-1 bg-surface-container-lowest rounded-full p-1 shadow-sm border border-surface-variant mb-6">
        {(["All", "Active", "Offers", "Rejected"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-full text-[13px] font-[500] font-label-md transition-all active:scale-95 pill-squeeze ${
              tab === t
                ? "bg-primary text-on-primary font-bold"
                : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
            }`}
          >
            {t}
            {t === "Offers" && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[9px] font-bold">
                1
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Application List */}
      <div className="space-y-4 flex-grow">
        {visible.map((app) => {
          const isOpen = expanded === app.company;
          return (
            <div
              key={app.company}
              className={`bg-surface-container-lowest ambient-shadow rounded-[24px] border transition-all overflow-hidden ${
                isOpen
                  ? "border-secondary-fixed"
                  : "border-outline-variant/20 hover:border-outline-variant"
              }`}
            >
              {/* Row Header */}
              <button
                onClick={() => setExpanded(isOpen ? null : app.company)}
                className="w-full flex items-center gap-4 p-5 text-left"
              >
                <div
                  className={`w-12 h-12 rounded-full ${app.logoBg} flex items-center justify-center font-black text-lg shrink-0`}
                >
                  {app.initial}
                </div>
                <div className="flex-grow min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[16px] leading-[24px] font-headline-lg font-bold text-primary">
                      {app.company}
                    </h3>
                    {app.urgent && (
                      <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[9px] font-bold uppercase tracking-wider animate-pulse">
                        Action Needed
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] leading-[20px] font-body-md text-on-surface-variant truncate">
                    {app.role} · {app.ctc} · Applied {app.appliedOn}
                  </p>
                </div>
                <span
                  className={`hidden sm:inline-flex px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusStyles[app.status]}`}
                >
                  {app.status === "Offer" ? "Offer Received" : app.status}
                </span>
                <span
                  className={`material-symbols-outlined text-on-surface-variant transition-transform ${isOpen ? "rotate-180" : ""}`}
                >
                  expand_more
                </span>
              </button>

              {/* Expanded Timeline */}
              {isOpen && (
                <div className="px-5 pb-6 pt-2 border-t border-surface-container-high">
                  {/* Stepper */}
                  <div className="flex items-start justify-between mt-4 mb-6 px-2 sm:px-8 relative">
                    {/* Connecting line */}
                    <div className="absolute top-[18px] left-[calc(2rem+16px)] right-[calc(2rem+16px)] h-0.5 bg-surface-container-high hidden sm:block"></div>
                    <div
                      className="absolute top-[18px] left-[calc(2rem+16px)] h-0.5 bg-secondary-fixed transition-all duration-500 hidden sm:block"
                      style={{
                        width: `${(app.currentStage / (stages.length - 1)) * 100}%`,
                        maxWidth: "calc(100% - 4rem - 32px)",
                      }}
                    ></div>

                    {stages.map((stage, idx) => {
                      const done = idx <= app.currentStage;
                      const active = idx === app.currentStage;
                      return (
                        <div
                          key={stage}
                          className="relative z-10 flex flex-col items-center gap-2 w-16 sm:w-auto"
                        >
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all ${
                              done
                                ? "bg-secondary-fixed border-secondary-fixed text-on-secondary-fixed"
                                : "bg-surface-container-lowest border-surface-container-highest text-on-surface-variant"
                            } ${active ? "ring-4 ring-secondary-fixed/30" : ""}`}
                          >
                            <span className="material-symbols-outlined text-base icon-fill">
                              {done ? "check" : "radio_button_unchecked"}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] sm:text-[11px] font-semibold text-center leading-tight ${
                              done ? "text-primary" : "text-on-surface-variant"
                            }`}
                          >
                            {stage}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Current status detail */}
                  <div
                    className={`rounded-2xl p-4 flex items-start justify-between gap-4 ${
                      app.status === "Offer"
                        ? "bg-purple-500/5 border border-purple-200"
                        : app.status === "Rejected"
                          ? "bg-surface-container-low"
                          : "bg-secondary-fixed/20"
                    }`}
                  >
                    <div>
                      <p className="text-[14px] leading-[20px] font-[500] font-label-md text-primary mb-1">
                        {app.timelineDetail}
                      </p>
                      {app.note && (
                        <p className="text-[12px] leading-[16px] font-body-md text-error mt-1 flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">
                            schedule
                          </span>
                          {app.note}
                        </p>
                      )}
                    </div>
                    {app.status === "Offer" && (
                      <div className="flex gap-2 shrink-0">
                        <button className="bg-primary text-on-primary px-5 py-2 rounded-full text-[12px] font-[600] font-label-sm hover:opacity-90 active:scale-95 transition-all pill-squeeze">
                          Accept Offer
                        </button>
                        <button className="border border-outline-variant text-on-surface-variant px-4 py-2 rounded-full text-[12px] font-[600] font-label-sm hover:bg-surface-container-high transition-colors pill-squeeze">
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Empty state */}
      {visible.length === 0 && (
        <div className="flex-grow flex flex-col items-center justify-center py-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">
            folder_open
          </span>
          <h3 className="text-[18px] font-headline-lg font-bold text-primary mb-1">
            Nothing here yet
          </h3>
          <p className="text-[14px] font-body-md text-on-surface-variant">
            Your applications in this category will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
