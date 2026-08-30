"use client";

import { useState } from "react";

import { useEligibilityStore } from "@/components/eligibility-store";

function profileForm(profile: { full_name: string | null; phone: string | null; gender: string | null; reservation_category: string | null }) {
  return {
    full_name: profile.full_name ?? "",
    phone: profile.phone ?? "",
    gender: profile.gender ?? "",
    reservation_category: profile.reservation_category ?? "",
  };
}

export default function StudentProfilePage() {
  const { profile, applications, loading: storeLoading, saveProfile } = useEligibilityStore();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [form, setForm] = useState(() => profileForm(profile ?? { full_name: "", phone: "", gender: "", reservation_category: "" }));

  function handleEdit() {
    if (profile) setForm(profileForm(profile));
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    setNotice(null);
    try {
      await saveProfile(form);
      setEditing(false);
      setNotice({ kind: "ok", text: "Profile updated successfully." });
    } catch (e) {
      setNotice({ kind: "err", text: e instanceof Error ? e.message : "Failed to save." });
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (profile) setForm(profileForm(profile));
    setEditing(false);
    setNotice(null);
  }

  if (storeLoading || !profile) {
    return (
      <div className="flex-grow flex items-center justify-center py-16">
        <span className="material-symbols-outlined animate-spin text-[40px] text-outline-variant">
          progress_activity
        </span>
      </div>
    );
  }

  const appliedCount = applications.length;
  const offerCount = applications.filter((a) => a.status === "accepted").length;

  const completionItems = [
    { label: "Personal Information", done: !!profile.full_name && !!profile.phone },
    { label: "Academic Details", done: true },
    { label: "Resume Uploaded", done: false, action: true },
    { label: "Phone Number Verified", done: !!profile.phone },
    { label: "Skills Added", done: true },
  ];
  const completedCount = completionItems.filter((i) => i.done).length;
  const completionPct = Math.round((completedCount / completionItems.length) * 100);

  return (
    <div className="flex flex-col flex-grow">
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
            My Profile
          </h1>
          <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
            Keep your details up to date — recruiters see this during
            shortlisting.
          </p>
        </div>
        {!editing ? (
          <button
            onClick={handleEdit}
            className="bg-primary text-on-primary px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:opacity-90 active:scale-95 transition-all pill-squeeze flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-base">edit</span>
            Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleCancel}
              disabled={saving}
              className="border border-outline-variant text-on-surface-variant px-5 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:bg-surface-container-high transition-colors pill-squeeze"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-secondary-fixed text-on-secondary-fixed px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:bg-secondary-fixed-dim active:scale-95 transition-all pill-squeeze disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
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

      <div className="grid grid-cols-12 gap-6 flex-grow">
        {/* Left Column */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          {/* Identity Card */}
          <div className="bg-tertiary text-on-tertiary rounded-[28px] p-8 card-shadow shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-secondary-fixed rounded-full blur-[80px] opacity-15 pointer-events-none"></div>
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="relative mb-4">
                <div className="w-24 h-24 rounded-full bg-secondary-fixed-dim flex items-center justify-center">
                  <span className="material-symbols-outlined text-on-secondary-fixed-variant text-4xl">
                    person
                  </span>
                </div>
              </div>
              <h2 className="text-[20px] leading-[28px] font-headline-lg font-bold">
                {profile.full_name}
              </h2>
              <p className="text-[12px] text-on-primary-fixed-variant mt-1">
                {profile.roll_number} · {profile.department_code} · {profile.season}
              </p>
              <span className="mt-3 px-3 py-1 rounded-full bg-secondary-fixed/20 text-secondary-fixed text-[11px] font-semibold uppercase tracking-wider">
                Placement Eligible
              </span>

              <div className="grid grid-cols-3 gap-2 w-full mt-6">
                {[
                  { value: profile.cgpa != null ? Number(profile.cgpa).toFixed(1) : "—", label: "CGPA" },
                  { value: String(appliedCount).padStart(2, "0"), label: "Applied" },
                  { value: String(offerCount).padStart(2, "0"), label: "Offer" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="bg-primary-container/60 rounded-2xl py-3 border border-tertiary-fixed-dim/10"
                  >
                    <p className="text-[18px] font-headline-lg font-bold text-secondary-fixed">
                      {s.value}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-on-primary-fixed-variant">
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Completion Checklist */}
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold">
                Profile Completion
              </h3>
              <span className="text-[14px] font-headline-lg font-bold text-primary">
                {completionPct}%
              </span>
            </div>
            <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden mb-5">
              <div
                className="bg-secondary-fixed h-full rounded-full transition-all"
                style={{ width: `${completionPct}%` }}
              ></div>
            </div>
            <div className="space-y-3">
              {completionItems.map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      item.done
                        ? "bg-secondary-fixed text-on-secondary-fixed"
                        : "bg-error-container text-on-error-container"
                    }`}
                  >
                    <span className="material-symbols-outlined text-xs icon-fill">
                      {item.done ? "check" : "close"}
                    </span>
                  </div>
                  <span
                    className={`text-[13px] font-body-md flex-grow ${
                      item.done ? "text-on-surface-variant" : "text-primary font-medium"
                    }`}
                  >
                    {item.label}
                  </span>
                  {item.action && !item.done && (
                    <button className="text-[11px] font-semibold text-primary underline decoration-secondary-fixed decoration-2 underline-offset-2 hover:text-secondary transition-colors">
                      Fix
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column — Editable Sections */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Personal Info */}
          <section className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
            <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">badge</span>
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { label: "Full Name", key: "full_name", locked: false },
                { label: "College Email", value: profile.email, locked: true },
                { label: "Phone Number", key: "phone", locked: false },
                {
                  label: "Gender",
                  key: "gender",
                  locked: false,
                  type: "select" as const,
                  options: [
                    { value: "", label: "Select" },
                    { value: "male", label: "Male" },
                    { value: "female", label: "Female" },
                    { value: "other", label: "Other" },
                    { value: "prefer_not_to_say", label: "Prefer not to say" },
                  ],
                },
                {
                  label: "Reservation Category",
                  key: "reservation_category",
                  locked: false,
                  type: "select" as const,
                  options: [
                    { value: "", label: "Select" },
                    { value: "General", label: "General" },
                    { value: "OBC", label: "OBC" },
                    { value: "SC", label: "SC" },
                    { value: "ST", label: "ST" },
                    { value: "EWS", label: "EWS" },
                  ],
                },
              ].map((field) => (
                <div key={field.label}>
                  <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-2">
                    {field.label}
                    {field.locked && (
                      <span className="ml-1 material-symbols-outlined text-xs align-middle text-outline-variant">
                        lock
                      </span>
                    )}
                  </label>
                  {field.type === "select" ? (
                    <select
                      value={(field.key ? form[field.key as keyof typeof form] : "") ?? ""}
                      disabled={field.locked || !editing}
                      onChange={(e) =>
                        field.key &&
                        setForm((f) => ({ ...f, [field.key!]: e.target.value }))
                      }
                      className={`w-full bg-surface-container-low rounded-2xl px-4 py-3 text-[14px] font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all ${
                        field.locked || !editing ? "opacity-80 cursor-not-allowed" : ""
                      }`}
                    >
                      {field.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={(field.key ? form[field.key as keyof typeof form] : "") ?? ""}
                      disabled={field.locked || !editing}
                      onChange={(e) =>
                        field.key &&
                        setForm((f) => ({ ...f, [field.key!]: e.target.value }))
                      }
                      className={`w-full bg-surface-container-low rounded-2xl px-4 py-3 text-[14px] font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all ${
                        field.locked || !editing ? "opacity-80 cursor-not-allowed" : ""
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Academic Details */}
          <section className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
            <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">school</span>
              Academic Details
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Roll Number", value: profile.roll_number },
                { label: "Department", value: profile.department_code },
                { label: "CGPA (out of 10)", value: profile.cgpa != null ? String(Number(profile.cgpa).toFixed(2)) : "—" },
                { label: "Active Backlogs", value: String(profile.active_backlog_count) },
                { label: "Graduation Year", value: String(profile.graduation_year) },
                { label: "Batch", value: profile.batch_label },
                { label: "Attendance %", value: profile.attendance_percent != null ? `${Number(profile.attendance_percent).toFixed(1)}%` : "—" },
                { label: "Category", value: profile.reservation_category ?? "—" },
              ].map((field) => (
                <div key={field.label}>
                  <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-2">
                    {field.label}
                  </label>
                  <input
                    defaultValue={field.value}
                    disabled
                    className="w-full bg-surface-container-low rounded-2xl px-3 py-2.5 text-[14px] font-body-md text-on-surface opacity-80 cursor-not-allowed"
                  />
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">info</span>
              Academic fields are synced from college records. Contact the T&P
              Cell for corrections.
            </p>
          </section>

          {/* Skills & Resume */}
          <section className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow">
            <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">psychology</span>
              Skills &amp; Resume
            </h3>

            <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-3">
              Skills
            </label>
            <div className="flex flex-wrap gap-2 mb-6">
              {["React", "Python", "Java", "SQL", "Git"].map((skill) => (
                <span
                  key={skill}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-[500] font-label-md ${
                    editing
                      ? "bg-secondary-container text-on-secondary-container"
                      : "bg-surface-container-high text-on-surface"
                  }`}
                >
                  {skill}
                </span>
              ))}
            </div>

            <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-3">
              Resume (PDF)
            </label>
            <div className="rounded-3xl p-8 flex flex-col items-center justify-center text-center border border-error/30 bg-error-container/30">
              <span className="material-symbols-outlined text-[40px] mb-3 text-error">
                warning
              </span>
              <p className="text-[14px] font-[500] font-label-md text-primary mb-1">
                No resume uploaded yet
              </p>
              <p className="text-[12px] font-body-md text-error">
                Required before you can register for drives
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
