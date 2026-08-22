"use client";

import Link from "next/link";

export default function StudentDashboardPage() {
  return (
    <div className="flex flex-col flex-grow gap-6">
      {/* Welcome Banner */}
      <div className="bg-secondary-fixed rounded-[28px] p-8 relative overflow-hidden text-on-secondary-fixed">
        <div className="absolute -right-10 -bottom-10 w-56 h-56 bg-white/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider opacity-70 mb-1">
              Placement Season AY 2025-26
            </p>
            <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg mb-2">
              Hey, Priya! 👋
            </h1>
            <p className="text-[14px] leading-[20px] font-body-md opacity-80 max-w-lg">
              You have <strong>2 drives</strong> closing this week and{" "}
              <strong>1 offer</strong> awaiting your response.
            </p>
          </div>
          {/* Profile Completion */}
          <div className="bg-surface-container-lowest/90 backdrop-blur-sm rounded-3xl p-5 min-w-[260px] text-on-surface">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant uppercase tracking-wider">
                Profile Completion
              </span>
              <span className="text-[14px] font-bold font-headline-lg text-primary">
                72%
              </span>
            </div>
            <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden mb-3">
              <div className="bg-secondary-fixed h-full w-[72%] rounded-full"></div>
            </div>
            <p className="text-[12px] leading-[16px] font-[500] font-label-md text-error flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">
                warning
              </span>
              Resume not uploaded
            </p>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            label: "Applied Drives",
            value: "05",
            sub: "This season",
            icon: "work",
            iconBg: "bg-blue-50",
            iconText: "text-blue-600",
          },
          {
            label: "Active Offers",
            value: "01",
            sub: "TCS Digital · ₹7.5 LPA",
            icon: "card_giftcard",
            iconBg: "bg-purple-50",
            iconText: "text-purple-600",
          },
          {
            label: "Pending Actions",
            value: "02",
            sub: "Offer response + resume upload",
            icon: "priority_high",
            iconBg: "bg-orange-50",
            iconText: "text-orange-600",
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
              {kpi.value}
            </p>
            <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-2">
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6 flex-grow">
        {/* Left: Upcoming Drives */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold">
                Upcoming Drives
              </h3>
              <Link
                href="/student/drives"
                className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary hover:text-secondary transition-colors"
              >
                View All
              </Link>
            </div>
            <div className="space-y-4">
              {[
                {
                  initial: "G",
                  bg: "bg-blue-50",
                  text: "text-blue-600",
                  company: "Google",
                  role: "Software Engineer",
                  ctc: "₹45 LPA",
                  tier: "Super Dream",
                  tierBg: "bg-yellow-500/10",
                  tierText: "text-yellow-600",
                  date: "Aug 28, 2026",
                  eligible: true,
                },
                {
                  initial: "N",
                  bg: "bg-green-50",
                  text: "text-green-600",
                  company: "NVIDIA",
                  role: "GPU Architect Intern → FTE",
                  ctc: "₹32 LPA",
                  tier: "Dream",
                  tierBg: "bg-purple-500/10",
                  tierText: "text-purple-600",
                  date: "Sep 02, 2026",
                  eligible: true,
                },
                {
                  initial: "I",
                  bg: "bg-indigo-50",
                  text: "text-indigo-600",
                  company: "Infosys",
                  role: "Systems Engineer",
                  ctc: "₹4.5 LPA",
                  tier: "Mass",
                  tierBg: "bg-blue-500/10",
                  tierText: "text-blue-600",
                  date: "Aug 24, 2026",
                  eligible: false,
                  reason: "CGPA below 7.0 threshold",
                },
              ].map((drive) => (
                <div
                  key={drive.company}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-colors ${
                    drive.eligible
                      ? "border-outline-variant/20 hover:border-secondary-fixed bg-surface-container-lowest"
                      : "border-transparent bg-surface-container-low opacity-70"
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full ${drive.bg} ${drive.text} flex items-center justify-center font-black text-lg shrink-0`}
                  >
                    {drive.initial}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-[14px] leading-[20px] font-[500] font-label-md text-primary">
                        {drive.company}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${drive.tierBg} ${drive.tierText}`}
                      >
                        {drive.tier}
                      </span>
                    </div>
                    <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant truncate">
                      {drive.role} · {drive.ctc}
                    </p>
                    {!drive.eligible && (
                      <p className="text-[11px] text-error mt-0.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">
                          block
                        </span>
                        Not Eligible: {drive.reason}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0 hidden sm:block">
                    <p className="text-[11px] text-on-surface-variant flex items-center gap-1 justify-end">
                      <span className="material-symbols-outlined text-[14px]">
                        calendar_month
                      </span>
                      {drive.date}
                    </p>
                  </div>
                  {drive.eligible ? (
                    <button className="shrink-0 bg-primary text-on-primary px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm hover:opacity-90 active:scale-95 transition-all pill-squeeze">
                      Register
                    </button>
                  ) : (
                    <span className="shrink-0 w-8 h-8 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-lg">
                        close
                      </span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity Timeline */}
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
            <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold mb-6">
              Recent Activity
            </h3>
            <div className="space-y-0">
              {[
                {
                  icon: "card_giftcard",
                  color: "text-purple-600 bg-purple-50",
                  title: "Offer received from TCS Digital",
                  detail: "Core · ₹7.5 LPA — response due in 48 hours",
                  time: "2h ago",
                },
                {
                  icon: "fact_check",
                  color: "text-green-600 bg-green-50",
                  title: "Eligibility verified for NVIDIA Drive",
                  detail: "You meet all 3 criteria (CGPA ≥ 7.5, 0 backlogs)",
                  time: "Yesterday",
                },
                {
                  icon: "how_to_reg",
                  color: "text-blue-600 bg-blue-50",
                  title: "Registered for Google Drive",
                  detail: "Software Engineer · Super Dream tier",
                  time: "2 days ago",
                },
                {
                  icon: "description",
                  color: "text-orange-600 bg-orange-50",
                  title: "Resume review feedback available",
                  detail: "T&P Cell suggested 2 improvements",
                  time: "5 days ago",
                },
              ].map((activity, idx) => (
                <div key={idx} className="flex gap-4">
                  {/* Timeline rail */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full ${activity.color} flex items-center justify-center shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {activity.icon}
                      </span>
                    </div>
                    {idx < 3 ? (
                      <div className="w-px flex-grow bg-surface-container-high my-1"></div>
                    ) : null}
                  </div>
                  <div className={`${idx !== 3 ? "pb-6" : ""} flex-grow`}>
                    <div className="flex justify-between items-start gap-2">
                      <p className="text-[14px] leading-[20px] font-[500] font-label-md text-primary">
                        {activity.title}
                      </p>
                      <span className="text-[11px] text-on-surface-variant whitespace-nowrap shrink-0">
                        {activity.time}
                      </span>
                    </div>
                    <p className="text-[12px] leading-[16px] font-body-md text-on-surface-variant mt-0.5">
                      {activity.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          {/* Your Offer Card */}
          <div className="bg-tertiary text-on-tertiary rounded-[28px] p-6 card-shadow shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-secondary-fixed rounded-full blur-[80px] opacity-15 pointer-events-none"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-[16px] leading-[24px] font-body-md font-semibold">
                  Your Offer
                </h3>
                <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-semibold">
                  Core
                </span>
              </div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center font-black text-lg">
                  T
                </div>
                <div>
                  <p className="text-[16px] leading-[24px] font-headline-lg font-bold">
                    TCS Digital
                  </p>
                  <p className="text-[12px] text-on-primary-fixed-variant">
                    Software Developer · Full Time
                  </p>
                </div>
              </div>
              <div className="flex items-end justify-between bg-primary-container/60 rounded-2xl p-4 mb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-on-primary-fixed-variant">
                    CTC
                  </p>
                  <p className="text-[32px] leading-[40px] font-[600] font-headline-lg text-secondary-fixed">
                    ₹7.5L
                  </p>
                </div>
                <div className="flex items-center gap-1 text-[12px] text-on-primary-fixed-variant">
                  <span className="material-symbols-outlined text-base text-error">
                    schedule
                  </span>
                  Expires in 48h
                </div>
              </div>
              <button className="w-full bg-secondary-fixed text-on-secondary-fixed py-3 rounded-full font-label-md text-[14px] font-[600] hover:bg-secondary-fixed-dim active:scale-[0.98] transition-all pill-squeeze">
                Respond to Offer
              </button>
            </div>
          </div>

          {/* Interview Schedule */}
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-[16px] leading-[24px] font-body-md text-primary font-semibold">
                Interview Schedule
              </h3>
              <span className="material-symbols-outlined text-on-surface-variant cursor-pointer hover:text-primary">
                more_vert
              </span>
            </div>
            <div className="space-y-4">
              {[
                {
                  initial: "G",
                  bg: "bg-blue-100",
                  text: "text-blue-800",
                  company: "Google — Technical Round 1",
                  mode: "On Campus · CSE Lab 2",
                  time: "Aug 27 · 10:00 AM",
                  urgent: true,
                },
                {
                  initial: "N",
                  bg: "bg-green-100",
                  text: "text-green-800",
                  company: "NVIDIA — Pre-Placement Talk",
                  mode: "Main Auditorium",
                  time: "Aug 30 · 2:00 PM",
                  urgent: false,
                },
              ].map((item) => (
                <div
                  key={item.company}
                  className="flex items-center gap-3 p-3 rounded-2xl hover:bg-surface-container-low transition-colors cursor-pointer border border-transparent hover:border-outline-variant/20"
                >
                  <div
                    className={`w-10 h-10 rounded-full ${item.bg} ${item.text} flex items-center justify-center font-bold text-sm shrink-0`}
                  >
                    {item.initial}
                  </div>
                  <div className="flex-grow min-w-0">
                    <p className="text-[13px] font-[500] font-label-md text-primary truncate">
                      {item.company}
                    </p>
                    <p className="text-[11px] text-on-surface-variant truncate">
                      {item.mode}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    {item.urgent && (
                      <span className="block px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[9px] font-semibold mb-1">
                        SOON
                      </span>
                    )}
                    <p className="text-[11px] text-on-surface-variant">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
