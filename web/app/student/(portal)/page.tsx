"use client";

import Link from "next/link";

import { useAuth } from "@/components/auth-provider";
import { useEligibilityStore } from "@/components/eligibility-store";

function formatCtc(amount: number | null): string {
  if (amount == null) return "—";
  return `₹${(amount / 100000).toFixed(1)} LPA`;
}

const tierChip: Record<string, { bg: string; text: string }> = {
  super_dream: { bg: "bg-yellow-500/10", text: "text-yellow-600" },
  dream: { bg: "bg-purple-500/10", text: "text-purple-600" },
  core: { bg: "bg-green-500/10", text: "text-green-600" },
  mass: { bg: "bg-blue-500/10", text: "text-blue-600" },
};

export default function StudentDashboardPage() {
  const { principal } = useAuth();
  const { drives, applications, loading } = useEligibilityStore();

  const firstName =
    principal.email
      ?.split("@")[0]
      .split(/[._-]+/)[0]
      .replace(/^./, (c) => c.toUpperCase()) ?? "there";

  const eligibleCount = drives.filter(
    (d) => d.eligibility.result === "eligible"
  ).length;
  const appliedCount = applications.length;
  const offersCount = applications.filter((a) => a.status === "offered").length;

  const topDrives = [...drives]
    .sort((a, b) => {
      const aOk = a.eligibility.result === "eligible" ? 0 : 1;
      const bOk = b.eligibility.result === "eligible" ? 0 : 1;
      return aOk - bOk;
    })
    .slice(0, 3);

  const activity = applications.slice(0, 4).map((a) => ({
    icon:
      a.status === "applied"
        ? "how_to_reg"
        : a.status === "offered"
          ? "card_giftcard"
          : a.status === "rejected"
            ? "cancel"
            : "fact_check",
    color:
      a.status === "offered"
        ? "text-purple-600 bg-purple-50"
        : a.status === "rejected"
          ? "text-red-600 bg-red-50"
          : "text-blue-600 bg-blue-50",
    title: `Application at ${a.company_name ?? "company"}`,
    detail: `${a.job_profile_title} · ${a.status}`,
    time: new Date(a.applied_at).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    }),
  }));

  return (
    <div className="flex flex-col flex-grow gap-6">
      {/* Welcome Banner */}
      <div className="bg-secondary-fixed rounded-[28px] p-8 relative overflow-hidden text-on-secondary-fixed">
        <div className="absolute -right-10 -bottom-10 w-56 h-56 bg-white/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider opacity-70 mb-1">
              Placement Season 2026-27
            </p>
            <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg mb-2">
              Hey, {firstName}! 👋
            </h1>
            <p className="text-[14px] leading-[20px] font-body-md opacity-80 max-w-lg">
              You&apos;re eligible for <strong>{eligibleCount}</strong> open{" "}
              {eligibleCount === 1 ? "drive" : "drives"} and have{" "}
              <strong>{appliedCount}</strong> active{" "}
              {appliedCount === 1 ? "application" : "applications"} this season.
            </p>
          </div>
          <div className="bg-surface-container-lowest/90 backdrop-blur-sm rounded-3xl p-5 min-w-[260px] text-on-surface">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant uppercase tracking-wider">
                Eligible Right Now
              </span>
              <span className="text-[14px] font-bold font-headline-lg text-primary">
                {loading ? "—" : `${eligibleCount}/${drives.length}`}
              </span>
            </div>
            <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden mb-3">
              <div
                className="bg-secondary-fixed h-full rounded-full transition-all duration-500"
                style={{
                  width: `${
                    drives.length === 0
                      ? 0
                      : (eligibleCount / drives.length) * 100
                  }%`,
                }}
              ></div>
            </div>
            <p className="text-[12px] leading-[16px] font-[500] font-label-md text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">
                verified
              </span>
              Verified live by the policy engine
            </p>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            label: "Applied Drives",
            value: String(appliedCount).padStart(2, "0"),
            sub: "This season",
            icon: "work",
            iconBg: "bg-blue-50",
            iconText: "text-blue-600",
          },
          {
            label: "Active Offers",
            value: String(offersCount).padStart(2, "0"),
            sub: offersCount > 0 ? "Response pending" : "None yet",
            icon: "card_giftcard",
            iconBg: "bg-purple-50",
            iconText: "text-purple-600",
          },
          {
            label: "Open & Eligible",
            value: String(eligibleCount).padStart(2, "0"),
            sub: "Ready to apply now",
            icon: "task_alt",
            iconBg: "bg-green-50",
            iconText: "text-green-600",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant">
                {kpi.label}
              </p>
              <div
                className={`w-10 h-10 ${kpi.iconBg} ${kpi.iconText} rounded-full flex items-center justify-center`}
              >
                <span className="material-symbols-outlined text-xl">
                  {kpi.icon}
                </span>
              </div>
            </div>
            <p className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-primary">
              {loading ? "—" : kpi.value}
            </p>
            <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-2">
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6 flex-grow">
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Upcoming Drives */}
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold">
                Open Drives
              </h3>
              <Link
                href="/student/drives"
                className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary hover:text-secondary transition-colors"
              >
                View All
              </Link>
            </div>
            <div className="space-y-4">
              {topDrives.map((drive) => {
                const isEligible = drive.eligibility.result === "eligible";
                const chip = tierChip[drive.tier_code] ?? {
                  bg: "bg-surface-container-high",
                  text: "text-on-surface-variant",
                };
                const applied = applications.some(
                  (a) => a.job_profile_id === drive.job_profile_id
                );
                return (
                  <div
                    key={drive.job_profile_id}
                    className={`flex items-center gap-4 p-4 rounded-2xl border transition-colors ${
                      isEligible
                        ? "border-outline-variant/20 hover:border-secondary-fixed bg-surface-container-lowest"
                        : "border-transparent bg-surface-container-low opacity-70"
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-black text-lg shrink-0">
                      {(drive.company_name ?? "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-[14px] leading-[20px] font-[500] font-label-md text-primary">
                          {drive.company_name ?? drive.title}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${chip.bg} ${chip.text}`}
                        >
                          {drive.tier_label}
                        </span>
                      </div>
                      <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant truncate">
                        {drive.title} · {formatCtc(drive.ctc_amount)}
                      </p>
                      {!isEligible && (
                        <p className="text-[11px] text-error mt-0.5 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">
                            block
                          </span>
                          Not Eligible:{" "}
                          {drive.eligibility.reasons[0]?.human_readable ??
                            "Requirements not met"}
                        </p>
                      )}
                    </div>
                    {isEligible ? (
                      applied ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface-container-high text-on-surface-variant text-[12px] font-[600] font-label-sm cursor-default">
                          <span className="material-symbols-outlined text-base">
                            task_alt
                          </span>
                          Applied
                        </span>
                      ) : (
                        <Link
                          href="/student/drives"
                          className="shrink-0 bg-primary text-on-primary px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm hover:opacity-90 active:scale-95 transition-all pill-squeeze"
                        >
                          Apply
                        </Link>
                      )
                    ) : (
                      <span className="shrink-0 w-8 h-8 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-lg">
                          close
                        </span>
                      </span>
                    )}
                  </div>
                );
              })}
              {!loading && topDrives.length === 0 && (
                <p className="text-[13px] text-on-surface-variant py-6 text-center">
                  No open published drives yet — check back soon.
                </p>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
            <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold mb-6">
              Recent Activity
            </h3>
            {activity.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant py-4 text-center">
                Your application history will appear here.
              </p>
            ) : (
              <div className="space-y-0">
                {activity.map((activityItem, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full ${activityItem.color} flex items-center justify-center shrink-0`}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {activityItem.icon}
                        </span>
                      </div>
                      {idx < activity.length - 1 ? (
                        <div className="w-px flex-grow bg-surface-container-high my-1"></div>
                      ) : null}
                    </div>
                    <div className={`${idx !== activity.length - 1 ? "pb-6" : ""} flex-grow`}>
                      <div className="flex justify-between items-start gap-2">
                        <p className="text-[14px] leading-[20px] font-[500] font-label-md text-primary">
                          {activityItem.title}
                        </p>
                        <span className="text-[11px] text-on-surface-variant whitespace-nowrap shrink-0">
                          {activityItem.time}
                        </span>
                      </div>
                      <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant mt-0.5">
                        {activityItem.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          {/* Season Snapshot */}
          <div className="bg-tertiary text-on-tertiary rounded-[28px] p-6 card-shadow shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-secondary-fixed rounded-full blur-[80px] opacity-15 pointer-events-none"></div>
            <div className="relative z-10">
              <h3 className="text-[16px] leading-[24px] font-body-md font-semibold mb-4">
                Season Snapshot
              </h3>
              <div className="space-y-3">
                {[
                  {
                    label: "Drives open",
                    value: loading ? "—" : String(drives.length),
                  },
                  {
                    label: "You're eligible for",
                    value: loading ? "—" : String(eligibleCount),
                  },
                  {
                    label: "Applications submitted",
                    value: loading ? "—" : String(appliedCount),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex justify-between items-center bg-primary-container/60 rounded-2xl px-4 py-3"
                  >
                    <span className="text-[12px] font-label-md text-on-primary-fixed-variant">
                      {row.label}
                    </span>
                    <span className="text-[18px] font-headline-lg font-bold text-secondary-fixed">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
              <Link
                href="/student/drives"
                className="block text-center w-full mt-4 bg-secondary-fixed text-on-secondary-fixed py-3 rounded-full font-label-md text-[14px] font-[600] hover:bg-secondary-fixed-dim active:scale-[0.98] transition-all pill-squeeze"
              >
                Browse Drives
              </Link>
            </div>
          </div>

          {/* How Eligibility Works */}
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold">
                Your Eligibility, Explained
              </h3>
            </div>
            <ul className="space-y-3">
              {[
                "Every verdict comes from your T&P Cell's official rules — not manual checks.",
                "Blocked? You always see exactly which rule and why.",
                "Decisions are frozen per drive, so they can't change after you apply.",
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2 text-[13px] leading-[20px] font-body-md text-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-base text-secondary mt-0.5">
                    check_circle
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
