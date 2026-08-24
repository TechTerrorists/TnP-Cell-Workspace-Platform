"use client";

import { useState } from "react";

import {
  useEligibilityStore,
  type Application,
} from "@/components/eligibility-store";

const statusStyles: Record<string, string> = {
  applied: "bg-blue-500/10 text-blue-600",
  shortlisted: "bg-green-500/10 text-green-600",
  offered: "bg-purple-500/10 text-purple-600",
  rejected: "bg-surface-container-highest text-on-surface-variant",
  no_show: "bg-surface-container-highest text-on-surface-variant",
  withdrawn: "bg-surface-container-highest text-on-surface-variant",
};

const statusLabels: Record<string, string> = {
  applied: "Applied",
  shortlisted: "Shortlisted",
  offered: "Offer Received",
  rejected: "Rejected",
  no_show: "No Show",
  withdrawn: "Withdrawn",
};

const stages = ["Registered", "Eligibility", "Shortlisted", "Interview", "Offer"];

const stageIndex: Record<Application["status"], number> = {
  applied: 1,
  shortlisted: 2,
  offered: 4,
  rejected: 1,
  no_show: 1,
  withdrawn: 0,
};

type Tab = "All" | "Active" | "Offers" | "Rejected";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function StudentApplicationsPage() {
  const [tab, setTab] = useState<Tab>("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const { applications, loading, error, refresh } = useEligibilityStore();

  const offersCount = applications.filter((a) => a.status === "offered").length;

  const visible = applications.filter((a) => {
    if (tab === "All") return true;
    if (tab === "Active")
      return ["applied", "shortlisted"].includes(a.status);
    if (tab === "Offers") return a.status === "offered";
    return ["rejected", "withdrawn", "no_show"].includes(a.status);
  });

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
            My Applications
          </h1>
          <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
            Track the progress of every drive you&apos;ve registered for.
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 bg-surface-container-lowest border border-surface-variant rounded-full px-5 py-2.5 text-[13px] font-label-md font-[500] text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-all shadow-sm active:scale-95 disabled:opacity-60"
        >
          <span
            className={`material-symbols-outlined text-base ${loading ? "animate-spin" : ""}`}
          >
            refresh
          </span>
          Refresh
        </button>
      </header>

      <div className="inline-flex self-start items-center gap-1 bg-surface-container-lowest rounded-full p-1 shadow-sm border border-surface-variant mb-6">
        {(["All", "Active", "Offers", "Rejected"] as Tab[]).map((t) => (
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
            {t === "Offers" && offersCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[9px] font-bold">
                {offersCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-2xl bg-error-container/60 border border-error/30 px-4 py-3 text-[13px] font-body-md text-on-error-container">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex-grow flex items-center justify-center py-16">
          <span className="material-symbols-outlined animate-spin text-[40px] text-outline-variant">
            progress_activity
          </span>
        </div>
      ) : (
        <>
          <div className="space-y-4 flex-grow">
            {visible.map((app) => {
              const isOpen = expanded === app.id;
              const currentStage = stageIndex[app.status];
              const evaluation = app.eligibility_evaluation as {
                result?: string;
                reasons?: { human_readable: string }[];
                evaluated_against_policy_version?: string;
                evaluated_at?: string;
              };
              return (
                <div
                  key={app.id}
                  className={`bg-surface-container-lowest ambient-shadow rounded-[24px] border transition-all overflow-hidden ${
                    isOpen
                      ? "border-secondary-fixed"
                      : "border-outline-variant/20 hover:border-outline-variant"
                  }`}
                >
                  <button
                    onClick={() => setExpanded(isOpen ? null : app.id)}
                    className="w-full flex items-center gap-4 p-5 text-left"
                  >
                    <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-black text-lg shrink-0">
                      {(app.company_name ?? "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-grow min-w-0">
                      <h3 className="text-[16px] leading-[24px] font-headline-lg font-bold text-primary">
                        {app.company_name ?? app.job_profile_title}
                      </h3>
                      <p className="text-[13px] leading-[20px] font-body-md text-on-surface-variant truncate">
                        {app.job_profile_title} · Applied{" "}
                        {formatDate(app.applied_at)}
                      </p>
                    </div>
                    <span
                      className={`hidden sm:inline-flex px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusStyles[app.status]}`}
                    >
                      {statusLabels[app.status]}
                    </span>
                    <span
                      className={`material-symbols-outlined text-on-surface-variant transition-transform ${isOpen ? "rotate-180" : ""}`}
                    >
                      expand_more
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-6 pt-2 border-t border-surface-container-high">
                      <div className="flex items-start justify-between mt-4 mb-6 px-2 sm:px-8 relative">
                        <div className="absolute top-[18px] left-[calc(2rem+16px)] right-[calc(2rem+16px)] h-0.5 bg-surface-container-high hidden sm:block"></div>
                        <div
                          className="absolute top-[18px] left-[calc(2rem+16px)] h-0.5 bg-secondary-fixed transition-all duration-500 hidden sm:block"
                          style={{
                            width: `${(currentStage / (stages.length - 1)) * 100}%`,
                            maxWidth: "calc(100% - 4rem - 32px)",
                          }}
                        ></div>

                        {stages.map((stage, idx) => {
                          const done = idx <= currentStage && app.status !== "rejected";
                          const active = idx === currentStage;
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

                      <div className="rounded-2xl p-4 bg-secondary-fixed/20">
                        <p className="text-[14px] leading-[20px] font-[500] font-label-md text-primary mb-1">
                          Eligibility verified against policy{" "}
                          {evaluation?.evaluated_against_policy_version ?? "—"} ·{" "}
                          {evaluation?.result === "eligible"
                            ? "cleared automatically at apply time"
                            : (evaluation?.result ?? "recorded")}
                        </p>
                        <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant mt-1 flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">
                            history
                          </span>
                          Decision frozen on{" "}
                          {evaluation?.evaluated_at
                            ? formatDate(evaluation.evaluated_at)
                            : formatDate(app.applied_at)}{" "}
                          — replayable for dispute resolution.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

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
        </>
      )}
    </div>
  );
}
