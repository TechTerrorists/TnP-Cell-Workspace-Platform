"use client";

import { useEffect, useState } from "react";

import { apiFetch } from "@/lib/api";

interface Offer {
  id: string;
  application_id: string;
  ctc_amount: number;
  offer_type: string;
  status: string;
  created_at: string;
  decided_at: string | null;
  student_name: string;
  roll_number: string;
  cgpa: number | null;
  department_code: string;
  job_profile_title: string;
  tier_code: string;
  tier_label: string;
}

const statusBadge: Record<string, { bg: string; text: string }> = {
  extended: { bg: "bg-blue-500/10", text: "text-blue-600" },
  accepted: { bg: "bg-green-500/10", text: "text-green-600" },
  declined: { bg: "bg-error-container/40", text: "text-error" },
  withdrawn: { bg: "bg-surface-container-high", text: "text-on-surface-variant" },
  expired: { bg: "bg-surface-container-high", text: "text-on-surface-variant" },
};

function formatCtc(amount: number): string {
  return `₹${(amount / 100000).toFixed(1)} LPA`;
}

export default function RecruiterOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    let cancelled = false;
    apiFetch<Offer[]>("/api/v1/recruiter/offers")
      .then((data) => {
        if (!cancelled) setOffers(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load offers");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filters = ["All", "Extended", "Accepted", "Declined"];
  const visible =
    filter === "All"
      ? offers
      : offers.filter((o) => o.status === filter.toLowerCase());

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-8">
        <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
          Offers
        </h1>
        <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
          Track offer status across all your drives.
        </p>
      </header>

      {error && (
        <div className="mb-6 rounded-2xl bg-error-container/60 border border-error/30 px-4 py-3 text-[13px] font-body-md text-on-error-container">
          {error}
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

      {loading ? (
        <div className="flex-grow flex items-center justify-center py-16">
          <span className="material-symbols-outlined animate-spin text-[40px] text-outline-variant">
            progress_activity
          </span>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center py-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">
            card_giftcard
          </span>
          <h3 className="text-[18px] font-headline-lg font-bold text-primary mb-1">
            No offers yet
          </h3>
          <p className="text-[14px] font-body-md text-on-surface-variant">
            Extend offers from the drive applicants page.
          </p>
        </div>
      ) : (
        <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] border border-outline-variant/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant/20">
                  {["Student", "Role", "CTC", "Tier", "Status", "Extended", "Decided"].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-[11px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((offer) => {
                  const badge = statusBadge[offer.status] ?? statusBadge.extended;
                  return (
                    <tr
                      key={offer.id}
                      className="border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <p className="text-[14px] font-[500] font-body-md text-on-surface">
                          {offer.student_name}
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          {offer.roll_number} · {offer.department_code}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-[13px] font-body-md text-on-surface-variant">
                        {offer.job_profile_title}
                      </td>
                      <td className="px-5 py-4 text-[14px] font-headline-lg font-bold text-primary">
                        {formatCtc(offer.ctc_amount)}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface-container-high text-on-surface-variant">
                          {offer.tier_label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.bg} ${badge.text}`}>
                          {offer.status.charAt(0).toUpperCase() + offer.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[12px] text-on-surface-variant">
                        {new Date(offer.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-5 py-4 text-[12px] text-on-surface-variant">
                        {offer.decided_at
                          ? new Date(offer.decided_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
