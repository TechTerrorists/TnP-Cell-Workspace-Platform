export default function OffersPage() {
  return (
    <div className="flex flex-col flex-grow">
      {/* Header */}
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary mb-2">
            Offer Policy Enforcement
          </h1>
          <p className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
            Manage and resolve multi-offer scenarios across student tiers.
          </p>
        </div>
        {/* Tier Legend */}
        <div className="flex items-center gap-3 bg-surface-container-lowest p-2 rounded-full shadow-[0px_10px_30px_rgba(0,0,0,0.04)] border border-surface-variant">
          <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant px-3 border-r border-surface-variant">
            Tiers:
          </span>
          <div className="flex gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-purple-500/10 text-purple-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>{" "}
              Dream
            </span>
            <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-yellow-500/10 text-yellow-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span>{" "}
              Super Dream
            </span>
            <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-green-500/10 text-green-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>{" "}
              Core
            </span>
            <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-blue-500/10 text-blue-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>{" "}
              Mass
            </span>
          </div>
        </div>
      </header>

      {/* Layout Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Center Column (Main Table & Simulation) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Actionable Table Card */}
          <div className="bg-surface-container-lowest rounded-[24px] p-6 shadow-[0px_10px_30px_rgba(0,0,0,0.04)] flex-grow">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[16px] leading-[24px] font-[400] font-label-md font-bold text-primary">
                Pending Resolutions
              </h2>
              <div className="flex gap-2">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-on-surface-variant text-sm">
                    search
                  </span>
                  <input
                    className="bg-surface-container-low border-none rounded-xl pl-10 pr-4 py-2 text-[14px] leading-[20px] tracking-[0.01em] font-[500] focus:ring-2 focus:ring-secondary-fixed transition-all w-64 text-on-surface"
                    placeholder="Search students..."
                    type="text"
                  />
                </div>
                <button className="bg-surface-container-low text-on-surface px-4 py-2 rounded-xl text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md hover:bg-surface-container-high transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">
                    filter_list
                  </span>{" "}
                  Filter
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-variant text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant uppercase tracking-wider">
                    <th className="pb-3 px-4 font-medium">Student Name</th>
                    <th className="pb-3 px-4 font-medium">Current Offer Tier</th>
                    <th className="pb-3 px-4 font-medium">CTC (LPA)</th>
                    <th className="pb-3 px-4 font-medium">
                      Status / Conflict
                    </th>
                    <th className="pb-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="text-[16px] leading-[24px] font-[400] font-body-md">
                  {/* Row 1: Conflict Auto-resolve */}
                  <tr className="border-b border-surface-container hover:bg-surface-container-low/50 transition-colors group">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-fixed-dim text-on-primary-fixed flex items-center justify-center font-bold text-sm">
                          AK
                        </div>
                        <div>
                          <div className="font-medium text-on-surface">
                            Arjun Kumar
                          </div>
                          <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                            CS2024001
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-purple-500/10 text-purple-600">
                        Dream
                      </span>
                    </td>
                    <td className="py-4 px-4 font-medium text-on-surface">
                      24.5
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="material-symbols-outlined text-error text-xl"
                          title="Multiple Offers Conflict"
                        >
                          warning
                        </span>
                        <div className="flex flex-col">
                          <span className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] text-error font-medium">
                            Conflict Detected
                          </span>
                          <span className="text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full w-fit mt-1">
                            Auto: Higher tier wins
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button className="bg-primary text-on-primary px-4 py-2 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm hover:bg-tertiary-container transition-colors pill-squeeze">
                        Resolve
                      </button>
                    </td>
                  </tr>

                  {/* Row 2: Pending */}
                  <tr className="border-b border-surface-container hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-fixed-dim text-on-primary-fixed flex items-center justify-center font-bold text-sm">
                          SP
                        </div>
                        <div>
                          <div className="font-medium text-on-surface">
                            Sneha Patel
                          </div>
                          <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                            IT2024045
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-green-500/10 text-green-600">
                        Core
                      </span>
                    </td>
                    <td className="py-4 px-4 font-medium text-on-surface">
                      8.0
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-surface-container-highest text-on-surface-variant flex items-center gap-1 w-fit">
                        <span className="material-symbols-outlined text-sm">
                          schedule
                        </span>{" "}
                        Pending
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container">
                        <span className="material-symbols-outlined text-lg">
                          more_horiz
                        </span>
                      </button>
                    </td>
                  </tr>

                  {/* Row 3: Accepted / Locked */}
                  <tr className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-fixed-dim text-on-primary-fixed flex items-center justify-center font-bold text-sm">
                          RJ
                        </div>
                        <div>
                          <div className="font-medium text-on-surface">
                            Rahul Joshi
                          </div>
                          <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                            EC2024102
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-yellow-500/10 text-yellow-600">
                        Super Dream
                      </span>
                    </td>
                    <td className="py-4 px-4 font-medium text-on-surface">
                      45.0
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 rounded-full text-[12px] leading-[16px] font-[600] font-label-sm bg-secondary/10 text-secondary flex items-center gap-1 w-fit">
                        <span className="material-symbols-outlined text-sm">
                          lock
                        </span>{" "}
                        Locked
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button className="text-on-surface-variant hover:text-primary transition-colors p-2 rounded-full hover:bg-surface-container">
                        <span className="material-symbols-outlined text-lg">
                          more_horiz
                        </span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Policy Simulation Card */}
          <div className="bg-surface-container-lowest rounded-[24px] p-6 shadow-[0px_10px_30px_rgba(0,0,0,0.04)] relative overflow-hidden">
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-secondary-fixed opacity-5 rounded-full blur-3xl"></div>
            <h2 className="text-[16px] leading-[24px] font-[400] font-label-md font-bold text-primary mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary">
                model_training
              </span>{" "}
              Policy Simulation: Arjun Kumar
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center relative">
              {/* Before State */}
              <div className="bg-surface-container-low p-4 rounded-xl border border-surface-variant relative">
                <div className="absolute -top-3 left-4 bg-surface-container-lowest px-2 text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant font-bold border border-surface-variant rounded-md">
                  BEFORE
                </div>
                <div className="space-y-3 mt-2">
                  <div className="bg-surface-container-lowest p-3 rounded-lg border border-surface-variant flex justify-between items-center shadow-sm">
                    <div>
                      <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-bold text-on-surface">
                        TCS Digital
                      </div>
                      <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                        Core • 7.5 LPA
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-secondary">
                      check_circle
                    </span>
                  </div>
                  <div className="bg-surface-container-lowest p-3 rounded-lg border-2 border-secondary-fixed/50 flex justify-between items-center shadow-sm">
                    <div>
                      <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-bold text-on-surface">
                        Amazon
                      </div>
                      <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                        Dream • 24.5 LPA
                      </div>
                    </div>
                    <span className="text-[12px] leading-[16px] font-[600] font-label-sm font-bold text-secondary-fixed bg-tertiary-container px-2 py-1 rounded-full">
                      New Offer
                    </span>
                  </div>
                </div>
              </div>

              {/* Arrow Indicator */}
              <div className="hidden md:flex absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-surface-container-lowest rounded-full p-2 border border-surface-variant shadow-sm z-10">
                <span className="material-symbols-outlined text-primary">
                  arrow_forward
                </span>
              </div>

              {/* After State */}
              <div className="bg-surface-container-low p-4 rounded-xl border border-surface-variant relative">
                <div className="absolute -top-3 left-4 bg-surface-container-lowest px-2 text-[12px] leading-[16px] font-[600] font-label-sm text-secondary font-bold border border-secondary-fixed rounded-md">
                  AFTER (AUTO-RESOLVED)
                </div>
                <div className="space-y-3 mt-2">
                  <div className="bg-surface-container-lowest p-3 rounded-lg border border-surface-variant flex justify-between items-center opacity-50 relative overflow-hidden">
                    <div className="absolute top-1/2 left-0 w-full h-px bg-on-surface-variant"></div>
                    <div>
                      <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-bold text-on-surface-variant">
                        TCS Digital
                      </div>
                      <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                        Core • 7.5 LPA
                      </div>
                    </div>
                    <div className="text-[12px] leading-[16px] font-[600] font-label-sm font-bold text-error border border-error px-2 py-0.5 rounded rotate-[-10deg] absolute right-2 top-2 bg-surface-container-lowest">
                      WITHDRAWN
                    </div>
                  </div>
                  <div className="bg-surface-container-lowest p-3 rounded-lg border border-surface-variant flex justify-between items-center shadow-sm bg-gradient-to-r from-secondary-fixed/10 to-transparent">
                    <div>
                      <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-bold text-on-surface">
                        Amazon
                      </div>
                      <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                        Dream • 24.5 LPA
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-secondary/10 text-secondary border border-secondary/20 flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">
                        lock
                      </span>{" "}
                      LOCKED
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Stats & Deadlines) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          {/* Quick Stats Bento */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-primary-container text-on-primary rounded-[24px] p-5 shadow-[0px_10px_30px_rgba(0,0,0,0.04)]">
              <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-primary-container mb-1">
                Conflicts Found
              </div>
              <div className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-secondary-fixed">
                14
              </div>
              <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-primary-container mt-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">
                  auto_awesome
                </span>{" "}
                12 Auto-resolvable
              </div>
            </div>
            <div className="bg-surface-container-lowest rounded-[24px] p-5 shadow-[0px_10px_30px_rgba(0,0,0,0.04)] border border-surface-variant/50">
              <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mb-1">
                Pending Action
              </div>
              <div className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-primary">
                02
              </div>
              <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-error mt-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">
                  priority_high
                </span>{" "}
                Manual review req.
              </div>
            </div>
          </div>

          {/* Deadline Timers */}
          <div className="bg-surface-container-lowest rounded-[24px] p-6 shadow-[0px_10px_30px_rgba(0,0,0,0.04)] flex-grow">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[16px] leading-[24px] font-[400] font-label-md font-bold text-primary">
                Impending Deadlines
              </h2>
              <button className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant hover:text-primary transition-colors">
                View All
              </button>
            </div>
            <div className="space-y-6">
              {/* Timer 1 */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 relative">
                  <svg
                    className="circular-chart text-error"
                    viewBox="0 0 36 36"
                  >
                    <path
                      className="circle-bg"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    ></path>
                    <path
                      className="circle"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      stroke="currentColor"
                      strokeDasharray="85, 100"
                    ></path>
                    <text
                      className="percentage"
                      style={{
                        fill: "currentColor",
                        fontWeight: "bold",
                        fontSize: "0.35em",
                      }}
                      x="18"
                      y="20.35"
                    >
                      2h
                    </text>
                  </svg>
                </div>
                <div className="flex-grow">
                  <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-bold text-on-surface flex justify-between">
                    <span>Infosys - Mass</span>
                    <span className="text-error text-[12px] leading-[16px] font-[600] font-label-sm">
                      Critical
                    </span>
                  </div>
                  <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-1">
                    45 students pending acceptance. Offers expire today 5:00 PM.
                  </div>
                </div>
              </div>
              <hr className="border-surface-variant/50" />
              {/* Timer 2 */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 relative">
                  <svg
                    className="circular-chart text-yellow-500"
                    viewBox="0 0 36 36"
                  >
                    <path
                      className="circle-bg"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    ></path>
                    <path
                      className="circle"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      stroke="currentColor"
                      strokeDasharray="40, 100"
                    ></path>
                    <text
                      className="percentage"
                      style={{
                        fill: "currentColor",
                        fontWeight: "bold",
                        fontSize: "0.35em",
                      }}
                      x="18"
                      y="20.35"
                    >
                      1d
                    </text>
                  </svg>
                </div>
                <div className="flex-grow">
                  <div className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-bold text-on-surface flex justify-between">
                    <span>Google - Super Dream</span>
                  </div>
                  <div className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mt-1">
                    2 student conflicts require manual review before tomorrow.
                  </div>
                </div>
              </div>
            </div>
            <button className="w-full mt-6 bg-surface-container text-on-surface-variant py-3 rounded-full text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md hover:bg-surface-container-high transition-colors font-medium">
              Send Reminders
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
