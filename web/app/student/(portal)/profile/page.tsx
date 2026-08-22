"use client";

import { useState } from "react";

const skills = ["React", "Python", "Java", "SQL", "Git"];

export default function StudentProfilePage() {
  const [skillList, setSkillList] = useState(skills);
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col flex-grow">
      {/* Header */}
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
            onClick={() => setEditing(true)}
            className="bg-primary text-on-primary px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:opacity-90 active:scale-95 transition-all pill-squeeze flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-base">edit</span>
            Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="border border-outline-variant text-on-surface-variant px-5 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:bg-surface-container-high transition-colors pill-squeeze"
            >
              Cancel
            </button>
            <button
              onClick={() => setEditing(false)}
              className="bg-secondary-fixed text-on-secondary-fixed px-6 py-2.5 rounded-full text-[13px] font-[600] font-label-md hover:bg-secondary-fixed-dim active:scale-95 transition-all pill-squeeze"
            >
              Save Changes
            </button>
          </div>
        )}
      </header>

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
                {editing && (
                  <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center border-4 border-tertiary hover:bg-secondary-fixed-dim transition-colors">
                    <span className="material-symbols-outlined text-sm">
                      photo_camera
                    </span>
                  </button>
                )}
              </div>
              <h2 className="text-[20px] leading-[28px] font-headline-lg font-bold">
                Priya Sharma
              </h2>
              <p className="text-[12px] text-on-primary-fixed-variant mt-1">
                CS2024001 · B.Tech CSE · AY 2025-26
              </p>
              <span className="mt-3 px-3 py-1 rounded-full bg-secondary-fixed/20 text-secondary-fixed text-[11px] font-semibold uppercase tracking-wider">
                Placement Eligible
              </span>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-2 w-full mt-6">
                {[
                  { value: "8.2", label: "CGPA" },
                  { value: "05", label: "Applied" },
                  { value: "01", label: "Offer" },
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
                72%
              </span>
            </div>
            <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden mb-5">
              <div className="bg-secondary-fixed h-full w-[72%] rounded-full"></div>
            </div>
            <div className="space-y-3">
              {[
                { label: "Personal Information", done: true },
                { label: "Academic Details", done: true },
                { label: "Resume Uploaded", done: false, action: true },
                { label: "Phone Number Verified", done: false, action: true },
                { label: "Skills Added", done: true },
              ].map((item) => (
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
              <span className="material-symbols-outlined text-secondary">
                badge
              </span>
              Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { label: "Full Name", value: "Priya Sharma" },
                {
                  label: "College Email",
                  value: "priya.sharma@college.edu",
                  locked: true,
                },
                { label: "Phone Number", value: "+91 98765 43210" },
                { label: "Date of Birth", value: "15 Mar 2004" },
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
                  <input
                    defaultValue={field.value}
                    disabled={field.locked || !editing}
                    className={`w-full bg-surface-container-low rounded-2xl px-4 py-3 text-[14px] font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all ${
                      field.locked || !editing
                        ? "opacity-80 cursor-not-allowed"
                        : ""
                    }`}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Academic Details */}
          <section className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
            <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">
                school
              </span>
              Academic Details
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Roll Number", value: "CS2024001" },
                { label: "Department", value: "CSE" },
                { label: "CGPA (out of 10)", value: "8.2" },
                { label: "Active Backlogs", value: "0" },
                { label: "Graduation Year", value: "2026" },
                { label: "Class XII %", value: "92.4" },
                { label: "Class X %", value: "94.0" },
                { label: "Category", value: "General" },
              ].map((field) => (
                <div key={field.label}>
                  <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-2">
                    {field.label}
                  </label>
                  <input
                    defaultValue={field.value}
                    disabled={!editing}
                    className={`w-full bg-surface-container-low rounded-2xl px-3 py-2.5 text-[14px] font-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary-fixed transition-all ${
                      !editing ? "opacity-80 cursor-not-allowed" : ""
                    }`}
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
              <span className="material-symbols-outlined text-secondary">
                psychology
              </span>
              Skills &amp; Resume
            </h3>

            {/* Skills */}
            <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-3">
              Skills
            </label>
            <div className="flex flex-wrap gap-2 mb-6">
              {skillList.map((skill) => (
                <span
                  key={skill}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-[500] font-label-md ${
                    editing
                      ? "bg-secondary-container text-on-secondary-container"
                      : "bg-surface-container-high text-on-surface"
                  }`}
                >
                  {skill}
                  {editing && (
                    <button
                      onClick={() =>
                        setSkillList(skillList.filter((s) => s !== skill))
                      }
                      className="hover:text-error transition-colors ml-0.5"
                    >
                      <span className="material-symbols-outlined text-sm">
                        close
                      </span>
                    </button>
                  )}
                </span>
              ))}
              {editing && (
                <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-dashed border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary text-[13px] font-[500] transition-colors">
                  <span className="material-symbols-outlined text-base">
                    add
                  </span>
                  Add Skill
                </button>
              )}
            </div>

            {/* Resume Upload */}
            <label className="block text-[11px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider text-on-surface-variant mb-3">
              Resume (PDF)
            </label>
            <div
              className={`rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-colors ${
                editing
                  ? "border-2 border-dashed border-outline-variant hover:border-secondary-fixed cursor-pointer bg-surface-container-low/50"
                  : "border border-error/30 bg-error-container/30"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[40px] mb-3 ${
                  editing ? "text-on-surface-variant" : "text-error"
                }`}
              >
                {editing ? "cloud_upload" : "warning"}
              </span>
              {editing ? (
                <>
                  <p className="text-[14px] font-[500] font-label-md text-primary mb-1">
                    Drop your resume here or click to browse
                  </p>
                  <p className="text-[12px] font-body-md text-on-surface-variant">
                    PDF only · Max size 5MB
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[14px] font-[500] font-label-md text-primary mb-1">
                    No resume uploaded yet
                  </p>
                  <p className="text-[12px] font-body-md text-error">
                    Required before you can register for drives
                  </p>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
