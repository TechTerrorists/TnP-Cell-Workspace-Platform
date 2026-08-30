"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { apiFetch } from "@/lib/api";

interface Drive {
  id: string;
  title: string;
  status: string;
  season: string;
  created_at: string;
  company_name: string;
  applicant_count: number;
  shortlisted_count: number;
  offered_count: number;
}

const statusStyles: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: "bg-surface-container-high", text: "text-on-surface-variant", label: "Draft" },
  pending_tpc_approval: { bg: "bg-yellow-500/10", text: "text-yellow-600", label: "Pending Approval" },
  published: { bg: "bg-green-500/10", text: "text-green-600", label: "Published" },
  closed: { bg: "bg-surface-container-high", text: "text-on-surface-variant", label: "Closed" },
  cancelled: { bg: "bg-error-container/40", text: "text-error", label: "Cancelled" },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function RecruiterDashboardPage() {
  const [drives, setDrives] = useState<Drive[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Drive[]>("/api/v1/recruiter/dashboard")
      .then((data) => {
        if (!cancelled) setDrives(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load drives");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-8">
        <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
          Recruiter Dashboard
        </h1>
        <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
          Manage your placement drives and candidate pipeline.
        </p>
      </header>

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
      ) : drives.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center py-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">
            work_outline
          </span>
          <h3 className="text-[18px] font-headline-lg font-bold text-primary mb-1">
            No drives yet
          </h3>
          <p className="text-[14px] font-body-md text-on-surface-variant">
            Your company&apos;s placement drives will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {drives.map((drive) => {
            const style = statusStyles[drive.status] ?? statusStyles.draft;
            return (
              <Link
                key={drive.id}
                href={`/recruiter/drives/${drive.id}`}
                className="group rounded-[24px] p-6 bg-surface-container-lowest ambient-shadow border border-outline-variant/20 hover:border-secondary-fixed transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-[18px] leading-[26px] font-headline-lg font-bold text-primary group-hover:text-secondary-fixed transition-colors">
                      {drive.title}
                    </h3>
                    <p className="text-[12px] text-on-surface-variant mt-0.5">
                      {drive.season} · Created {formatDate(drive.created_at)}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[11px] font-semibold ${style.bg} ${style.text}`}>
                    {style.label}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: drive.applicant_count, label: "Applicants", color: "text-primary" },
                    { value: drive.shortlisted_count, label: "Shortlisted", color: "text-green-600" },
                    { value: drive.offered_count, label: "Offered", color: "text-purple-600" },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-surface-container-low rounded-2xl p-3 text-center">
                      <p className={`text-[20px] font-headline-lg font-bold ${stat.color}`}>
                        {stat.value}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-1 text-[12px] font-[500] font-label-sm text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                  View Applicants
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
