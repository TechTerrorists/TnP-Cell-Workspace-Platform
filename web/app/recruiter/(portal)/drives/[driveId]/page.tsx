"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { apiFetch, ApiError } from "@/lib/api";

interface Applicant {
  application_id: string;
  status: string;
  applied_at: string;
  eligibility_evaluation: Record<string, unknown>;
  student_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  cgpa: number | null;
  active_backlog_count: number;
  attendance_percent: number | null;
  department_code: string;
  job_profile_id: string;
  job_profile_title: string;
  ctc_amount: number | null;
  tier_id: string;
  tier_code: string;
  tier_label: string;
}

interface DriveDetail {
  id: string;
  title: string;
  status: string;
  season: string;
  company_name: string;
}

const statusBadge: Record<string, { bg: string; text: string }> = {
  applied: { bg: "bg-blue-500/10", text: "text-blue-600" },
  shortlisted: { bg: "bg-green-500/10", text: "text-green-600" },
  rejected: { bg: "bg-error-container/40", text: "text-error" },
  offered: { bg: "bg-purple-500/10", text: "text-purple-600" },
  withdrawn: { bg: "bg-surface-container-high", text: "text-on-surface-variant" },
  no_show: { bg: "bg-surface-container-high", text: "text-on-surface-variant" },
};

export default function DriveDetailPage() {
  const params = useParams();
  const driveId = params.driveId as string;

  const [drive, setDrive] = useState<DriveDetail | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Offer modal state
  const [offerModal, setOfferModal] = useState<{ app: Applicant } | null>(null);
  const [offerForm, setOfferForm] = useState({ ctc_amount: "", offer_type: "regular" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<DriveDetail>(`/api/v1/recruiter/drives/${driveId}`),
      apiFetch<Applicant[]>(`/api/v1/recruiter/drives/${driveId}/applicants`),
    ])
      .then(([d, apps]) => {
        if (!cancelled) { setDrive(d); setApplicants(apps); }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load drive");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [driveId]);

  async function handleStatusChange(appId: string, newStatus: string) {
    setNotice(null);
    try {
      await apiFetch(`/api/v1/recruiter/applications/${appId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      setApplicants((prev) =>
        prev.map((a) => (a.application_id === appId ? { ...a, status: newStatus } : a))
      );
      setNotice({ kind: "ok", text: `Application ${newStatus}.` });
    } catch (e) {
      setNotice({
        kind: "err",
        text: e instanceof ApiError ? e.message : "Failed to update status.",
      });
    }
  }

  async function handleExtendOffer() {
    if (!offerModal) return;
    setSubmitting(true);
    setNotice(null);
    try {
      await apiFetch("/api/v1/recruiter/offers", {
        method: "POST",
        body: JSON.stringify({
          application_id: offerModal.app.application_id,
          tier_id: offerModal.app.tier_id,
          ctc_amount: parseFloat(offerForm.ctc_amount),
          offer_type: offerForm.offer_type,
        }),
      });
      setApplicants((prev) =>
        prev.map((a) =>
          a.application_id === offerModal.app.application_id
            ? { ...a, status: "offered" }
            : a
        )
      );
      setNotice({ kind: "ok", text: "Offer extended successfully." });
      setOfferModal(null);
    } catch (e) {
      setNotice({
        kind: "err",
        text: e instanceof ApiError ? e.message : "Failed to extend offer.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const total = applicants.length;
  const shortlisted = applicants.filter((a) => a.status === "shortlisted").length;
  const offered = applicants.filter((a) => a.status === "offered").length;

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-6">
        <Link
          href="/recruiter"
          className="inline-flex items-center gap-1 text-[13px] font-[500] font-label-md text-on-surface-variant hover:text-primary transition-colors mb-4"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Back to Dashboard
        </Link>
        {drive && (
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-1">
                {drive.title}
              </h1>
              <p className="text-[14px] text-on-surface-variant">
                {drive.season} · {drive.company_name}
              </p>
            </div>
          </div>
        )}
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
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { value: total, label: "Total Applicants", color: "text-primary" },
              { value: shortlisted, label: "Shortlisted", color: "text-green-600" },
              { value: offered, label: "Offered", color: "text-purple-600" },
            ].map((s) => (
              <div key={s.label} className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 text-center">
                <p className={`text-[24px] font-headline-lg font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Applicants Table */}
          {applicants.length === 0 ? (
            <div className="flex-grow flex flex-col items-center justify-center py-16 text-center">
              <span className="material-symbols-outlined text-[64px] text-outline-variant mb-4">
                people_outline
              </span>
              <h3 className="text-[18px] font-headline-lg font-bold text-primary mb-1">
                No applicants yet
              </h3>
              <p className="text-[14px] font-body-md text-on-surface-variant">
                Students will appear here once they apply.
              </p>
            </div>
          ) : (
            <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] border border-outline-variant/20 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-outline-variant/20">
                      {["Student", "CGPA", "Dept", "Applied", "Status", "Actions"].map((h) => (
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
                    {applicants.map((app) => {
                      const badge = statusBadge[app.status] ?? statusBadge.applied;
                      return (
                        <tr
                          key={app.application_id}
                          className="border-b border-outline-variant/10 last:border-0 hover:bg-surface-container-low/50 transition-colors"
                        >
                          <td className="px-5 py-4">
                            <div>
                              <p className="text-[14px] font-[500] font-body-md text-on-surface">
                                {app.full_name}
                              </p>
                              <p className="text-[11px] text-on-surface-variant">
                                {app.roll_number} · {app.email}
                              </p>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-[14px] font-body-md text-on-surface">
                            {app.cgpa != null ? Number(app.cgpa).toFixed(2) : "—"}
                          </td>
                          <td className="px-5 py-4 text-[13px] font-body-md text-on-surface-variant">
                            {app.department_code}
                          </td>
                          <td className="px-5 py-4 text-[12px] text-on-surface-variant">
                            {new Date(app.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.bg} ${badge.text}`}>
                              {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {app.status === "applied" && (
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => void handleStatusChange(app.application_id, "shortlisted")}
                                  className="px-3 py-1.5 rounded-full text-[11px] font-[600] bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors"
                                >
                                  Shortlist
                                </button>
                                <button
                                  onClick={() => void handleStatusChange(app.application_id, "rejected")}
                                  className="px-3 py-1.5 rounded-full text-[11px] font-[600] bg-error-container/40 text-error hover:bg-error-container/60 transition-colors"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            {app.status === "shortlisted" && (
                              <button
                                onClick={() => {
                                  setOfferModal({ app });
                                  setOfferForm({ ctc_amount: app.ctc_amount != null ? String(app.ctc_amount) : "", offer_type: "regular" });
                                }}
                                className="px-3 py-1.5 rounded-full text-[11px] font-[600] bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 transition-colors"
                              >
                                Extend Offer
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Offer Modal */}
      {offerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-container-lowest rounded-[28px] p-8 w-full max-w-md shadow-2xl border border-outline-variant/20">
            <h2 className="text-[20px] font-headline-lg font-bold text-primary mb-2">
              Extend Offer
            </h2>
            <p className="text-[13px] text-on-surface-variant mb-6">
              To <strong>{offerModal.app.full_name}</strong> for {offerModal.app.job_profile_title}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-2">
                  CTC (Annual, ₹)
                </label>
                <input
                  type="number"
                  value={offerForm.ctc_amount}
                  onChange={(e) => setOfferForm((f) => ({ ...f, ctc_amount: e.target.value }))}
                  placeholder="e.g. 600000"
                  className="w-full bg-surface-container-low rounded-2xl px-4 py-3 text-[14px] font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary-fixed"
                />
              </div>
              <div>
                <label className="block text-[11px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-2">
                  Offer Type
                </label>
                <select
                  value={offerForm.offer_type}
                  onChange={(e) => setOfferForm((f) => ({ ...f, offer_type: e.target.value }))}
                  className="w-full bg-surface-container-low rounded-2xl px-4 py-3 text-[14px] font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary-fixed"
                >
                  <option value="regular">Regular</option>
                  <option value="ppo">PPO (Pre-Placement Offer)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setOfferModal(null)}
                className="flex-1 border border-outline-variant text-on-surface-variant px-5 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:bg-surface-container-high transition-colors pill-squeeze"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleExtendOffer()}
                disabled={submitting || !offerForm.ctc_amount}
                className="flex-1 bg-primary text-on-primary px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:opacity-90 active:scale-95 transition-all pill-squeeze disabled:opacity-60"
              >
                {submitting ? "Sending…" : "Extend Offer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
