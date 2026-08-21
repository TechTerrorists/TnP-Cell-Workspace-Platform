export default function DashboardPage() {
  return (
    <div className="grid grid-cols-12 gap-6 flex-grow">
      {/* Header */}
      <div className="col-span-12 mb-2">
        <h1 className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary">
          Dashboard
        </h1>
      </div>

      {/* Hero Row (3 Cards) */}
      {/* Total Students */}
      <div className="col-span-12 lg:col-span-4 bg-secondary-fixed rounded-[24px] p-6 relative overflow-hidden text-on-secondary-fixed">
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div>
            <h3 className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md opacity-80 mb-1">
              Total Students Registered
            </h3>
            <p className="text-[12px] leading-[16px] font-[600] font-label-sm opacity-60 mb-4">
              Overall market sentiment and performance.
            </p>
          </div>
          <div>
            <div className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi">
              1,284
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface/30 text-on-secondary-fixed text-[12px] leading-[16px] font-[600] font-label-sm">
                +2.15%
                <span className="material-symbols-outlined text-sm ml-1">
                  trending_up
                </span>
              </span>
            </div>
          </div>
        </div>
        <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-2xl"></div>
      </div>

      {/* Active Drives */}
      <div className="col-span-12 lg:col-span-4 bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 relative overflow-hidden border border-outline-variant/20">
        <div className="relative z-10 flex flex-col h-full justify-between">
          <div>
            <h3 className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-on-surface-variant mb-1">
              Active Drives This Season
            </h3>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex -space-x-2">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-800 border border-white">
                  M
                </div>
                <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center text-[10px] font-bold text-red-800 border border-white">
                  A
                </div>
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center text-[10px] font-bold text-green-800 border border-white">
                  G
                </div>
              </div>
            </div>
          </div>
          <div>
            <div className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-primary">
              42
            </div>
            <div className="flex items-center gap-2 mt-2 text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
              <span>12 upcoming rounds</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[10px] ml-auto">
                -3.410
                <span className="material-symbols-outlined text-[10px] ml-1">
                  trending_down
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Overall Placement % */}
      <div className="col-span-12 lg:col-span-4 bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 relative overflow-hidden border border-outline-variant/20 flex flex-col justify-between">
        <div>
          <h3 className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-on-surface-variant mb-1">
            Overall Placement %
          </h3>
          <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant opacity-70">
            Current season progress.
          </p>
        </div>
        <div className="flex items-center justify-between mt-4">
          <div className="text-[48px] leading-[56px] tracking-[-0.02em] font-[300] font-display-kpi text-primary">
            84%
          </div>
          <div className="relative w-20 h-20">
            <svg
              className="w-full h-full transform -rotate-90"
              viewBox="0 0 100 100"
            >
              <circle
                className="stroke-surface-container-highest"
                cx="50"
                cy="50"
                fill="none"
                r="40"
                strokeWidth="8"
              ></circle>
              <circle
                className="stroke-secondary-fixed"
                cx="50"
                cy="50"
                fill="none"
                r="40"
                strokeDasharray="251.2"
                strokeDashoffset="40.19"
                strokeWidth="8"
              ></circle>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary">
                84%
              </span>
            </div>
          </div>
        </div>
        <div className="mt-4 bg-surface-container-high rounded-full h-2 w-full overflow-hidden">
          <div className="bg-secondary-fixed h-full w-[84%]"></div>
        </div>
      </div>

      {/* Center Area (Charts & Data) */}
      <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
        {/* Secondary Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex flex-col justify-between">
            <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mb-2">
              Top Recruiter
            </p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white font-bold text-xl">
                a
              </div>
              <div>
                <h4 className="text-[16px] leading-[24px] font-[400] font-body-md font-bold">
                  Amazon
                </h4>
                <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-secondary-fixed-dim">
                  ₹44 LPA
                </p>
              </div>
            </div>
          </div>
          <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mb-1">
                  Highest CTC
                </p>
                <p className="text-[24px] leading-[32px] font-[600] font-headline-lg-mobile text-primary">
                  ₹64
                  <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                    LPA
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant mb-1">
                  Median CTC
                </p>
                <p className="text-[24px] leading-[32px] font-[600] font-headline-lg-mobile text-primary">
                  ₹12
                  <span className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                    LPA
                  </span>
                </p>
              </div>
            </div>
          </div>
          <div className="bg-orange-50 ambient-shadow rounded-[24px] p-6 border border-orange-100 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute right-[-10px] top-[-10px] opacity-10">
              <span className="material-symbols-outlined text-[80px] text-orange-500">
                warning
              </span>
            </div>
            <div className="relative z-10">
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-orange-800 mb-2 font-semibold">
                Alert
              </p>
              <h4 className="text-[16px] leading-[24px] font-[400] font-body-md font-bold text-orange-900">
                45 Offers Pending
              </h4>
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-orange-700 mt-1">
                Requires immediate approval.
              </p>
            </div>
          </div>
        </div>

        {/* Main Chart Area */}
        <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-[16px] leading-[24px] font-[400] font-body-md text-on-surface-variant">
                Placement Trend
              </h3>
              <div className="flex items-end gap-3 mt-1">
                <span className="text-[32px] leading-[40px] tracking-[-0.01em] font-[600] font-headline-lg text-primary">
                  1,234
                </span>
                <span className="inline-flex items-center px-2 py-1 rounded bg-secondary-fixed/20 text-on-secondary-fixed text-[12px] leading-[16px] font-[600] font-label-sm mb-1">
                  29.2% ↑
                </span>
              </div>
              <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                Increased this year
              </p>
            </div>
            <div className="flex gap-2">
              {["1D", "1W", "1M"].map((period) => (
                <span
                  key={period}
                  className="px-3 py-1 text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant hover:bg-surface-container-high rounded-full cursor-pointer"
                >
                  {period}
                </span>
              ))}
              <span className="px-3 py-1 text-[12px] leading-[16px] font-[600] font-label-sm bg-secondary-fixed text-on-secondary-fixed rounded-full cursor-pointer">
                1Y
              </span>
              <span className="px-3 py-1 text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant hover:bg-surface-container-high rounded-full cursor-pointer">
                5Y
              </span>
            </div>
          </div>

          {/* Mock Chart */}
          <div className="relative flex-grow mt-4">
            {/* Tooltip */}
            <div className="absolute top-0 left-[40%] bg-surface-container-highest shadow-md rounded-lg p-2 text-[12px] leading-[16px] font-[600] font-label-sm z-10 border border-outline-variant/30 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-secondary-fixed"></div>
              <span className="font-bold text-primary">142 offers</span>
              <span className="text-on-surface-variant">· +18% MoM</span>
            </div>
            {/* Chart container with fixed height */}
            <div className="h-[220px] flex items-end justify-between gap-2 relative pb-8">
              {/* Baseline */}
              <div className="w-full bg-surface-container-highest h-[2px] absolute bottom-8 left-0"></div>
              {[
                { label: "Jan", height: 40, active: false },
                { label: "Feb", height: 55, active: false },
                { label: "Mar", height: 30, active: false },
                { label: "Apr", height: 60, active: false },
                { label: "May", height: 45, active: false },
                { label: "Jun", height: 85, active: true },
                { label: "Jul", height: 70, active: false },
                { label: "Aug", height: 50, active: false },
                { label: "Sep", height: 65, active: false },
                { label: "Oct", height: 55, active: false },
                { label: "Nov", height: 80, active: false },
                { label: "Dec", height: 90, active: false },
              ].map((bar) => (
                <div
                  key={bar.label}
                  className="flex flex-col items-center justify-end w-full relative group"
                  style={{ height: "100%" }}
                >
                  {bar.active && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-tertiary z-10"></div>
                  )}
                  <div
                    className={`w-8 rounded-t-sm transition-all ${bar.active ? "bg-secondary-fixed" : "bg-surface-container-highest"}`}
                    style={{ height: `${bar.height}%` }}
                  ></div>
                  <span
                    className={`text-[10px] mt-2 ${bar.active ? "font-bold text-primary" : "text-on-surface-variant"}`}
                  >
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Branch-wise Snapshot */}
        <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
          <h3 className="text-[16px] leading-[24px] font-[400] font-body-md text-primary font-semibold mb-4">
            Branch-wise Snapshot
          </h3>
          <div className="space-y-4">
            {[
              { branch: "CSE", placed: 240, total: 300, width: "80%" },
              { branch: "ECE", placed: 150, total: 220, width: "68%" },
              { branch: "ME", placed: 90, total: 180, width: "50%" },
            ].map((item) => (
              <div key={item.branch}>
                <div className="flex justify-between text-[12px] leading-[16px] font-[600] font-label-sm mb-1">
                  <span className="text-primary font-medium">
                    {item.branch}
                  </span>
                  <span className="text-on-surface-variant">
                    {item.placed} / {item.total} Placed
                  </span>
                </div>
                <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden flex">
                  <div
                    className="bg-secondary-fixed h-full"
                    style={{ width: item.width }}
                  ></div>
                  <div
                    className="bg-tertiary-fixed-dim h-full"
                    style={{ width: `${100 - parseInt(item.width)}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Sidebar Area */}
      <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
        {/* Live Drive Feed */}
        <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20 flex-grow">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[16px] leading-[24px] font-[400] font-body-md text-primary font-semibold">
              Live Drive Feed
            </h3>
            <button className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center hover:bg-surface-container-high">
              <span className="material-symbols-outlined text-sm">
                filter_list
              </span>
            </button>
          </div>
          <div className="space-y-4">
            {[
              {
                initial: "G",
                bg: "bg-blue-50",
                text: "text-blue-600",
                company: "Google",
                role: "Software Engineer II",
                status: "Interviews",
                statusBg: "bg-blue-100",
                statusText: "text-blue-800",
              },
              {
                initial: "M",
                bg: "bg-indigo-50",
                text: "text-indigo-600",
                company: "Microsoft",
                role: "Cloud Solutions Architect",
                status: "Result Declared",
                statusBg: "bg-secondary-fixed/20",
                statusText: "text-on-secondary-fixed",
              },
              {
                initial: "A",
                bg: "bg-red-50",
                text: "text-red-600",
                company: "Adobe",
                role: "MTS - 1",
                status: "Registration Open",
                statusBg: "bg-orange-100",
                statusText: "text-orange-800",
              },
              {
                initial: "a",
                bg: "bg-black",
                text: "text-white",
                company: "Amazon",
                role: "SDE I",
                status: "Pre-Placement Talk",
                statusBg: "bg-surface-container-highest",
                statusText: "text-on-surface",
              },
            ].map((item) => (
              <div
                key={item.company}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-low transition-colors cursor-pointer border border-transparent hover:border-outline-variant/20"
              >
                <div
                  className={`w-10 h-10 rounded-full ${item.bg} flex items-center justify-center ${item.text} font-bold text-lg`}
                >
                  {item.initial}
                </div>
                <div className="flex-grow">
                  <h4 className="text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-primary">
                    {item.company}
                  </h4>
                  <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant">
                    {item.role}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full ${item.statusBg} ${item.statusText} text-[10px] font-semibold whitespace-nowrap`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 py-2 text-[12px] leading-[16px] font-[600] font-label-sm text-primary font-semibold hover:bg-surface-container-low rounded-lg transition-colors">
            View All Drives
          </button>
        </div>

        {/* Recent Offers */}
        <div className="bg-surface-container-lowest ambient-shadow rounded-[24px] p-6 border border-outline-variant/20">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[16px] leading-[24px] font-[400] font-body-md text-primary font-semibold">
              Recent Offers
            </h3>
            <button className="w-8 h-8 rounded-full bg-tertiary text-on-tertiary flex items-center justify-center hover:bg-tertiary-container transition-colors shadow-sm">
              <span className="material-symbols-outlined text-sm">add</span>
            </button>
          </div>
          <div className="space-y-4">
            {[
              {
                name: "Rahul Sharma",
                company: "Google",
                amount: "₹32.5L",
                initials: "RS",
              },
              {
                name: "Priya Patel",
                company: "Microsoft",
                amount: "₹44.0L",
                initials: "PP",
              },
              {
                name: "Aman Singh",
                company: "Amazon",
                amount: "₹28.0L",
                initials: "AS",
              },
            ].map((student) => (
              <div
                key={student.name}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant font-bold text-xs">
                    {student.initials}
                  </div>
                  <div>
                    <h4 className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary font-semibold">
                      {student.name}
                    </h4>
                    <p className="text-[11px] text-on-surface-variant">
                      {student.company}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[12px] leading-[16px] font-[600] font-label-sm text-primary font-bold">
                    {student.amount}
                  </p>
                  <span className="text-[10px] text-secondary font-medium flex items-center justify-end gap-1">
                    <span className="material-symbols-outlined text-[10px]">
                      arrow_upward
                    </span>{" "}
                    Accepted
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
