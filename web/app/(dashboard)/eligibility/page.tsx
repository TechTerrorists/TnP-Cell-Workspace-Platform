"use client";

export default function EligibilityPage() {
  return (
    <div className="flex flex-col flex-grow">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-on-surface-variant mb-2">
          <span className="text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider font-semibold">
            Drive Configuration
          </span>
          <span className="material-symbols-outlined text-sm">
            chevron_right
          </span>
          <span className="text-[12px] leading-[16px] font-[600] font-label-sm uppercase tracking-wider font-semibold text-primary">
            NVIDIA
          </span>
        </div>
        <h1 className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-primary">
          Eligibility Rules — NVIDIA Drive
        </h1>
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-grow">
        {/* Left Column: Visual Rule-Builder */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Rule Builder Card */}
          <div className="bg-surface rounded-[28px] p-8 card-shadow border border-surface-container-high">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[24px] leading-[32px] font-[600] font-headline-lg-mobile text-primary">
                Condition Builder
              </h2>
              <button className="bg-primary text-on-primary px-4 py-2 rounded-full text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md hover:opacity-90 transition-opacity">
                Save Ruleset
              </button>
            </div>

            {/* Rule Stack */}
            <div className="space-y-4">
              {/* Rule Row 1 - CGPA */}
              <div className="flex items-center gap-3 bg-surface-container-low p-2 rounded-full border border-surface-container-high relative group">
                <div className="bg-primary text-on-primary px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm shadow-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">
                    school
                  </span>
                  CGPA
                </div>
                <div className="bg-surface-container-high text-on-surface px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm font-mono font-bold">
                  ≥
                </div>
                <div className="bg-surface border border-outline-variant px-6 py-2 rounded-full text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md font-bold text-primary shadow-sm flex-grow">
                  7.5
                </div>
                <button className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container flex items-center justify-center transition-colors absolute right-2 opacity-0 group-hover:opacity-100">
                  <span className="material-symbols-outlined text-[18px]">
                    close
                  </span>
                </button>
              </div>

              {/* AND Operator */}
              <div className="flex justify-center -my-2 relative z-10">
                <span className="bg-secondary-container text-on-secondary-container text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border-2 border-surface">
                  AND
                </span>
              </div>

              {/* Rule Row 2 - Active Backlogs */}
              <div className="flex items-center gap-3 bg-surface-container-low p-2 rounded-full border border-surface-container-high relative group">
                <div className="bg-primary text-on-primary px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm shadow-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">
                    warning
                  </span>
                  Active Backlogs
                </div>
                <div className="bg-surface-container-high text-on-surface px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm font-mono font-bold">
                  =
                </div>
                <div className="bg-surface border border-outline-variant px-6 py-2 rounded-full text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md font-bold text-primary shadow-sm flex-grow">
                  0
                </div>
                <button className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container flex items-center justify-center transition-colors absolute right-2 opacity-0 group-hover:opacity-100">
                  <span className="material-symbols-outlined text-[18px]">
                    close
                  </span>
                </button>
              </div>

              {/* AND Operator */}
              <div className="flex justify-center -my-2 relative z-10">
                <span className="bg-secondary-container text-on-secondary-container text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border-2 border-surface">
                  AND
                </span>
              </div>

              {/* Rule Row 3 - Branch */}
              <div className="flex items-center gap-3 bg-surface-container-low p-2 rounded-full border border-surface-container-high relative group">
                <div className="bg-primary text-on-primary px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm shadow-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">
                    account_tree
                  </span>
                  Branch
                </div>
                <div className="bg-surface-container-high text-on-surface px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm font-mono font-bold">
                  IN
                </div>
                <div className="bg-surface border border-outline-variant px-6 py-2 rounded-full text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md font-bold text-primary shadow-sm flex-grow flex gap-2 overflow-x-auto">
                  <span className="bg-surface-container-high px-2 py-0.5 rounded-md text-xs">
                    CSE
                  </span>
                  <span className="bg-surface-container-high px-2 py-0.5 rounded-md text-xs">
                    ECE
                  </span>
                </div>
                <button className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container flex items-center justify-center transition-colors absolute right-2 opacity-0 group-hover:opacity-100">
                  <span className="material-symbols-outlined text-[18px]">
                    close
                  </span>
                </button>
              </div>
            </div>

            {/* Add Condition Button */}
            <button className="mt-6 w-full border-2 border-dashed border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary bg-transparent rounded-full py-3 flex items-center justify-center gap-2 transition-colors font-label-md text-[14px] leading-[20px] tracking-[0.01em] font-[500]">
              <span className="material-symbols-outlined text-[20px]">
                add
              </span>
              Add Condition
            </button>
          </div>

          {/* Policy Locks Card */}
          <div className="bg-surface rounded-[28px] p-8 card-shadow border border-surface-container-high">
            <h3 className="text-[24px] leading-[32px] font-[600] font-headline-lg-mobile text-primary mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined">policy</span>
              Global Policy Overrides
            </h3>
            <div className="space-y-6">
              {/* Toggle 1 */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-primary">
                    Enforce One-Offer-Per-Student
                  </h4>
                  <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-1">
                    Automatically excludes students who already have a standing
                    offer.
                  </p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input
                    defaultChecked
                    type="checkbox"
                    className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-outline-variant transition-all duration-300"
                  />
                  <label className="toggle-label block overflow-hidden h-6 rounded-full bg-outline-variant cursor-pointer transition-colors duration-300"></label>
                </div>
              </div>
              <div className="h-px w-full bg-surface-container-highest"></div>

              {/* Toggle 2 */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-primary">
                    Block Dream Reapplication
                  </h4>
                  <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-1">
                    Prevents students holding a core offer from applying to a
                    lower tier.
                  </p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input
                    type="checkbox"
                    className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-outline-variant transition-all duration-300"
                  />
                  <label className="toggle-label block overflow-hidden h-6 rounded-full bg-outline-variant cursor-pointer transition-colors duration-300"></label>
                </div>
              </div>
              <div className="h-px w-full bg-surface-container-highest"></div>

              {/* Toggle 3 */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-primary">
                    Auto-freeze eligibility
                  </h4>
                  <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-1">
                    Locks the eligible student list 24 hours before the drive
                    starts.
                  </p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input
                    defaultChecked
                    type="checkbox"
                    className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer border-outline-variant transition-all duration-300"
                  />
                  <label className="toggle-label block overflow-hidden h-6 rounded-full bg-outline-variant cursor-pointer transition-colors duration-300"></label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Matched Students Panel */}
        <div className="lg:col-span-5 flex flex-col gap-6 h-full">
          <div className="bg-primary text-on-primary rounded-[28px] p-8 card-shadow shadow-2xl flex flex-col h-full relative overflow-hidden">
            {/* Atmospheric Gradient */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-secondary-fixed rounded-full blur-[100px] opacity-10 pointer-events-none"></div>

            <div className="flex justify-between items-center mb-8 relative z-10">
              <h2 className="text-[24px] leading-[32px] font-[600] font-headline-lg-mobile text-on-primary">
                Matched Students
              </h2>
              <button className="text-on-primary-fixed-variant hover:text-on-primary transition-colors">
                <span className="material-symbols-outlined">more_vert</span>
              </button>
            </div>

            {/* Donut Chart Area */}
            <div className="flex items-center gap-6 mb-8 relative z-10 bg-primary-container p-6 rounded-3xl border border-tertiary-fixed-dim/10">
              <div className="donut-chart flex-shrink-0">
                <div className="donut-inner flex flex-col items-center justify-center text-primary">
                  <span className="text-xl font-bold">22%</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-secondary-fixed"></div>
                  <span className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-on-primary text-3xl">
                    412
                  </span>
                  <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-primary-fixed-variant ml-1 uppercase tracking-wider">
                    Eligible
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-surface-container"></div>
                  <span className="text-[24px] leading-[32px] font-[600] font-headline-lg-mobile text-on-primary-fixed-variant">
                    1,438
                  </span>
                  <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-primary-fixed-variant ml-1 uppercase tracking-wider">
                    Ineligible
                  </span>
                </div>
              </div>
            </div>

            {/* Scrollable List */}
            <div className="flex-grow overflow-y-auto pr-2 relative z-10 space-y-3 max-h-[400px]">
              {/* Eligible Students */}
              {[
                { name: "Rahul Mehta", detail: "CSE • 8.2 CGPA" },
                { name: "Sneha Kapoor", detail: "ECE • 7.8 CGPA" },
              ].map((student) => (
                <div
                  key={student.name}
                  className="flex items-center justify-between p-3 rounded-2xl bg-primary-container border border-transparent hover:border-secondary-fixed/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high overflow-hidden flex items-center justify-center text-on-primary-container font-bold text-sm">
                      {student.name[0]}
                      {student.name.split(" ")[1][0]}
                    </div>
                    <div>
                      <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-on-primary">
                        {student.name}
                      </div>
                      <div className="text-[11px] text-on-primary-container">
                        {student.detail}
                      </div>
                    </div>
                  </div>
                  <div className="w-2 h-2 rounded-full bg-secondary-fixed shadow-[0_0_8px_rgba(183,246,79,0.8)]"></div>
                </div>
              ))}

              {/* Ineligible Students */}
              {[
                {
                  name: "Vikram Singh",
                  detail: "MECH • 7.1 CGPA",
                  reason: "Excluded: Branch mismatch (MECH)",
                  icon: "block",
                },
                {
                  name: "Ananya Desai",
                  detail: "CSE • 6.9 CGPA",
                  reason: "Excluded: CGPA < 7.5",
                  icon: "block",
                },
                {
                  name: "Karan Patel",
                  detail: "ECE • 8.1 CGPA",
                  reason: "Excluded: 1 Active Backlog",
                  icon: "warning",
                  isError: true,
                },
              ].map((student) => (
                <div
                  key={student.name}
                  className="flex flex-col gap-2 p-3 rounded-2xl bg-primary-container opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high overflow-hidden flex items-center justify-center text-on-primary-container font-bold text-sm grayscale">
                      {student.name[0]}
                      {student.name.split(" ")[1][0]}
                    </div>
                    <div>
                      <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-on-primary line-through decoration-on-primary-container">
                        {student.name}
                      </div>
                      <div className="text-[11px] text-on-primary-container">
                        {student.detail}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`ml-13 text-[10px] px-2 py-1 rounded-md inline-flex items-center gap-1 w-max border ${
                      student.isError
                        ? "bg-error-container/20 text-error-container border-error-container/30"
                        : "bg-surface-container/10 text-on-primary-fixed-variant border-surface-container/20"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[12px]">
                      {student.icon}
                    </span>
                    {student.reason}
                  </div>
                </div>
              ))}
            </div>

            <button className="w-full mt-4 bg-primary-fixed text-primary py-3 rounded-full font-label-md text-[14px] leading-[20px] tracking-[0.01em] font-[500] hover:bg-secondary-fixed hover:text-on-secondary-fixed transition-colors">
              View Full Roster
            </button>
          </div>
        </div>
      </div>

      {/* Audit Trail Footer */}
      <div className="mt-6 flex items-center gap-2 text-on-surface-variant text-[12px] leading-[16px] font-[600] font-label-sm border-t border-surface-container-high pt-4">
        <span className="material-symbols-outlined text-[16px]">history</span>
        <span>
          Rules last updated by <strong>Admin Sharma</strong> — 2h ago
        </span>
      </div>
    </div>
  );
}
