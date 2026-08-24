"use client";

import { useState } from "react";

import { apiFetch, ApiError } from "@/lib/api";
import {
  useEligibilityStore,
  type EligibleDrive,
} from "@/components/eligibility-store";

const tierStyles: Record<string, string> = {
  super_dream: "bg-yellow-500/10 text-yellow-600",
  dream: "bg-purple-500/10 text-purple-600",
  core: "bg-green-500/10 text-green-600",
  mass: "bg-blue-500/10 text-blue-600",
};

function formatCtc(amount: number | null): string {
  if (amount == null) return "—";
  return `₹${(amount / 100000).toFixed(1)} LPA`;
}

function initial(name: string | null): string {
  return (name ?? "?").charAt(0).toUpperCase();
}

export default function StudentDrivesPage() {
  const [filter, setFilter] = useState("All");
  const {
    drives,
    applications,
    loading,
    error,
    lastFetchedAt,
    refresh,
    markApplied,
  } = useEligibilityStore();
  const appliedTo = new Set(applications.map((a) => a.job_profile_id));
  const [applying, setApplying] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null
  );

  async function handleApply(drive: EligibleDrive) {
    setApplying(drive.job_profile_id);
    setNotice(null);
    try {
      await apiFetch("/api/v1/applications", {
        method: "POST",
        body: JSON.stringify({ job_profile_id: drive.job_profile_id }),
      });
      markApplied(drive.job_profile_id);
      setNotice({ kind: "ok", text: `Applied to ${drive.company_name ?? "drive"}` });
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === "DUPLICATE_APPLICATION") {
          markApplied(drive.job_profile_id);
          setNotice({ kind: "ok", text: "Already applied." });
        } else if (e.code === "ELIGIBILITY_BLOCKED") {
          const reasons =
            (e.details as { reasons?: { human_readable: string }[] })?.reasons ??
            [];
          const text =
            reasons.map((r) => r.human_readable).join(" ") ||
            "You are not eligible for this drive.";
          setNotice({ kind: "err", text });
        } else {
          setNotice({ kind: "err", text: e.message });
        }
      } else {
        setNotice({ kind: "err", text: "Something went wrong." });
      }
    } finally {
      setApplying(null);
    }
  }

  const filters = ["All", "Eligible", "Ineligible"];
  const visible =
    filter === "All"
      ? drives
      : filter === "Eligible"
        ? drives.filter(
            (d) =>
              d.eligibility.result === "eligible" ||
              d.eligibility.result === "eligible_pending_approval"
          )
        : drives.filter((d) => d.eligibility.result === "ineligible");

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
            Placement Drives
          </h1>
          <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
            Your live eligibility for every open drive this season.
          </p>
        </div>
        <button
          onClick={() => {
            refresh();
          }}
          disabled={loading}
          className="flex items-center gap-2 bg-surface-container-lowest border border-surface-variant rounded-full px-5 py-2.5 text-[13px] font-label-md font-[500] text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-all shadow-sm active:scale-95 disabled:opacity-60"
        >
          <span
            className={`material-symbols-outlined text-base ${loading ? "animate-spin" : ""}`}
          >
            refresh
          </span>
          {lastFetchedAt ? "Refresh" : "Loading"}
        </button>
      </header>

      {notice && (
        <div
          className={`mb-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-[13px] leading-[20px] font-body-md ${
            notice.kind === "ok"
              ? "bg-secondary-container/60 text-on-secondary-container"
              : "bg-error-container/60 border border-error/30 text-on-error-container"
          }`}
        >
          <span className="material-symbols-outlined text-[18px] mt-0.5">
            {notice.kind === "ok" ? "check_circle" : "error"}
          </span>
          {notice.text}
          <button
            onClick={() => setNotice(null)}
            className="ml-auto opacity-60 hover:opacity-100"
          >
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      )}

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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-grow">
            {visible.map((drive) => {
              const isEligible =
                drive.eligibility.result === "eligible" ||
                drive.eligibility.result === "eligible_pending_approval";
              const isPending =
                drive.eligibility.result === "eligible_pending_approval";
              const hasApplied = appliedTo.has(drive.job_profile_id);
              return (
                <div
                  key={drive.job_profile_id}
                  className={`rounded-[24px] p-6 relative overflow-hidden transition-all bg-surface-container-lowest ambient-shadow border border-outline-variant/20 ${
                    isEligible ? "hover:border-secondary-fixed" : ""
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-black text-lg">
                        {initial(drive.company_name)}
                      </div>
                      <div>
                        <h3 className="text-[16px] leading-[24px] font-headline-lg font-bold text-primary">
                          {drive.company_name ?? drive.drive_title}
                        </h3>
                        <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant">
                          {drive.title}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold ${tierStyles[drive.tier_code] ?? "bg-surface-container-high text-on-surface-variant"}`}
                    >
                      {drive.tier_label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-surface-container-low rounded-2xl p-3 mb-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">
                        CTC
                      </p>
                      <p className="text-[14px] font-headline-lg font-bold text-primary">
                        {formatCtc(drive.ctc_amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">
                        Status
                      </p>
                      <p className="text-[14px] font-headline-lg font-bold text-primary">
                        Open
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    {isEligible ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-[12px] leading-[16px] font-[600] font-label-sm text-secondary">
                          <span className="material-symbols-outlined text-base icon-fill">
                            check_circle
                          </span>
                          {isPending ? "Pending Approval" : "You're Eligible"}
                        </span>
                        {hasApplied ? (
                          <button
                            disabled
                            className="bg-surface-container-high text-on-surface-variant px-5 py-2.5 rounded-full text-[13px] font-[600] font-label-md cursor-default flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-base">
                              task_alt
                            </span>
                            Applied
                          </button>
                        ) : (
                          <button
                            onClick={() => void handleApply(drive)}
                            disabled={applying === drive.job_profile_id}
                            className="bg-primary text-on-primary px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:opacity-90 active:scale-95 transition-all pill-squeeze disabled:opacity-60"
                          >
                            {applying === drive.job_profile_id
                              ? "Applying…"
                              : "Apply Now"}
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
                        <span className="text-[11px] text-on-surface-variant bg-surface-container px-3 py-1 rounded-full max-w-[60%] truncate">
                          {drive.eligibility.reasons[0]?.human_readable ??
                            "Requirements not met"}
                        </span>
                      </>
                    )}
                  </div>

                  {!isEligible && drive.eligibility.reasons.length > 1 && (
                    <ul className="mt-3 space-y-1">
                      {drive.eligibility.reasons.slice(1).map((r, i) => (
                        <li
                          key={i}
                          className="text-[11px] text-on-surface-variant flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-sm">
                            info
                          </span>
                          {r.human_readable}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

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
        </>
      )}
    </div>
  );
}
