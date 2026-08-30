"use client";

import { useState } from "react";

import {
  useEligibilityStore,
  type StudentOffer,
} from "@/components/eligibility-store";

const statusBadge: Record<string, { bg: string; text: string; label: string }> = {
  extended: { bg: "bg-blue-500/10", text: "text-blue-600", label: "Awaiting Response" },
  accepted: { bg: "bg-green-500/10", text: "text-green-600", label: "Accepted" },
  declined: { bg: "bg-error-container/40", text: "text-error", label: "Declined" },
  withdrawn: { bg: "bg-surface-container-high", text: "text-on-surface-variant", label: "Withdrawn" },
  expired: { bg: "bg-surface-container-high", text: "text-on-surface-variant", label: "Expired" },
};

const tierChip: Record<string, { bg: string; text: string }> = {
  super_dream: { bg: "bg-yellow-500/10", text: "text-yellow-600" },
  dream: { bg: "bg-purple-500/10", text: "text-purple-600" },
  core: { bg: "bg-green-500/10", text: "text-green-600" },
  mass: { bg: "bg-blue-500/10", text: "text-blue-600" },
};

function formatCtc(amount: number): string {
  return `₹${(amount / 100000).toFixed(1)} LPA`;
}

export default function StudentOffersPage() {
  const { offers, loading, respondToOffer } = useEligibilityStore();
  const [deciding, setDeciding] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function handleDecision(offer: StudentOffer, decision: "accepted" | "declined") {
    setDeciding(offer.id);
    setNotice(null);
    try {
      await respondToOffer(offer.id, decision);
      setNotice({
        kind: "ok",
        text: decision === "accepted"
          ? `You accepted the offer from ${offer.company_name}.`
          : `You declined the offer from ${offer.company_name}.`,
      });
    } catch (e) {
      setNotice({
        kind: "err",
        text: e instanceof Error ? e.message : "Failed to respond.",
      });
    } finally {
      setDeciding(null);
    }
  }

  const pending = offers.filter((o) => o.status === "extended");
  const decided = offers.filter((o) => o.status !== "extended");

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-8">
        <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
          My Offers
        </h1>
        <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
          Review and respond to placement offers from companies.
        </p>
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
          <button onClick={() => setNotice(null)} className="ml-auto opacity-60 hover:opacity-100">
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex-grow flex items-center justify-center py-16">
          <span className="material-symbols-outlined animate-spin text-[40px] text-outline-variant">
            progress_activity
          </span>
        </div>
      ) : offers.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center py-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">
            card_giftcard
          </span>
          <h3 className="text-[18px] font-headline-lg font-bold text-primary mb-1">
            No offers yet
          </h3>
          <p className="text-[14px] font-body-md text-on-surface-variant">
            Offers from recruiters will appear here after you get shortlisted.
          </p>
        </div>
      ) : (
        <>
          {/* Pending Offers */}
          {pending.length > 0 && (
            <section className="mb-8">
              <h2 className="text-[18px] leading-[26px] font-headline-lg font-bold text-primary mb-4">
                Awaiting Your Response
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {pending.map((offer) => {
                  const chip = tierChip[offer.tier_code] ?? tierChip.mass;
                  return (
                    <div
                      key={offer.id}
                      className="rounded-[24px] p-6 bg-surface-container-lowest ambient-shadow border-2 border-purple-500/30 relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-[60px] pointer-events-none" />
                      <div className="relative z-10">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-[18px] font-headline-lg font-bold text-primary">
                              {offer.company_name}
                            </h3>
                            <p className="text-[12px] text-on-surface-variant">
                              {offer.job_profile_title}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-[11px] font-semibold ${chip.bg} ${chip.text}`}>
                            {offer.tier_label}
                          </span>
                        </div>

                        <div className="bg-surface-container-low rounded-2xl p-4 mb-4">
                          <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
                            Annual CTC
                          </p>
                          <p className="text-[28px] font-headline-lg font-black text-primary">
                            {formatCtc(offer.ctc_amount)}
                          </p>
                          <p className="text-[11px] text-on-surface-variant mt-1">
                            {offer.offer_type === "ppo" ? "Pre-Placement Offer" : "Full-Time Offer"}
                          </p>
                        </div>

                        <p className="text-[11px] text-on-surface-variant mb-4">
                          Extended {new Date(offer.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                        </p>

                        <div className="flex gap-3">
                          <button
                            onClick={() => void handleDecision(offer, "declined")}
                            disabled={deciding === offer.id}
                            className="flex-1 border border-outline-variant text-on-surface-variant px-5 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:bg-surface-container-high transition-colors pill-squeeze disabled:opacity-60"
                          >
                            {deciding === offer.id ? "…" : "Decline"}
                          </button>
                          <button
                            onClick={() => void handleDecision(offer, "accepted")}
                            disabled={deciding === offer.id}
                            className="flex-1 bg-primary text-on-primary px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:opacity-90 active:scale-95 transition-all pill-squeeze disabled:opacity-60"
                          >
                            {deciding === offer.id ? "…" : "Accept Offer"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Decided Offers */}
          {decided.length > 0 && (
            <section>
              <h2 className="text-[18px] leading-[26px] font-headline-lg font-bold text-primary mb-4">
                Past Decisions
              </h2>
              <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] border border-outline-variant/20 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-outline-variant/20">
                        {["Company", "Role", "CTC", "Status", "Decided"].map((h) => (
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
                      {decided.map((offer) => {
                        const badge = statusBadge[offer.status] ?? statusBadge.extended;
                        return (
                          <tr
                            key={offer.id}
                            className="border-b border-outline-variant/10 last:border-0"
                          >
                            <td className="px-5 py-4 text-[14px] font-[500] text-on-surface">
                              {offer.company_name}
                            </td>
                            <td className="px-5 py-4 text-[13px] text-on-surface-variant">
                              {offer.job_profile_title}
                            </td>
                            <td className="px-5 py-4 text-[14px] font-headline-lg font-bold text-primary">
                              {formatCtc(offer.ctc_amount)}
                            </td>
                            <td className="px-5 py-4">
                              <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.bg} ${badge.text}`}>
                                {badge.label}
                              </span>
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
            </section>
          )}
        </>
      )}
    </div>
  );
}
