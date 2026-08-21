export default function ReportsPage() {
  return (
    <div className="flex flex-col flex-grow">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-6">
        <div>
          <h1 className="font-headline-lg text-[32px] leading-[40px] tracking-[-0.01em] font-[600] text-primary mb-2">
            Reports & Analytics
          </h1>
          <p className="text-on-surface-variant font-[16px] leading-[24px] font-[400] font-body-md">
            Generate official reports and analyze placement trends.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 bg-surface-container-low p-2 rounded-xl shadow-[0px_10px_30px_rgba(0,0,0,0.04)] border border-white">
          <select className="bg-surface border-none text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-on-surface rounded-lg px-4 py-2 focus:ring-2 focus:ring-secondary-fixed focus:outline-none min-w-[140px] cursor-pointer">
            <option>AY 2025-26</option>
            <option>AY 2024-25</option>
            <option>AY 2023-24</option>
          </select>
          <select className="bg-surface border-none text-[14px] leading-[20px] tracking-[0.01em] font-[500] font-label-md text-on-surface rounded-lg px-4 py-2 focus:ring-2 focus:ring-secondary-fixed focus:outline-none min-w-[160px] cursor-pointer">
            <option>All Departments</option>
            <option>Computer Science</option>
            <option>Electronics</option>
            <option>Mechanical</option>
          </select>
          <div className="flex bg-surface rounded-lg p-1">
            <button className="px-4 py-1.5 rounded-md bg-secondary-fixed text-on-secondary-fixed font-[600] font-label-sm text-[12px] leading-[16px] shadow-sm">
              NIRF
            </button>
            <button className="px-4 py-1.5 rounded-md text-on-surface-variant font-[600] font-label-sm text-[12px] leading-[16px] hover:text-primary transition-colors">
              Internal
            </button>
            <button className="px-4 py-1.5 rounded-md text-on-surface-variant font-[600] font-label-sm text-[12px] leading-[16px] hover:text-primary transition-colors">
              Recruiter
            </button>
          </div>
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Export Form (Col Span 7) */}
        <div className="lg:col-span-7 glass-card rounded-[24px] p-8 flex flex-col h-full relative overflow-hidden">
          {/* Background Accent */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-secondary-fixed/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

          <div className="flex justify-between items-center mb-8 relative z-10">
            <div>
              <h2 className="font-headline-lg-mobile text-[24px] leading-[32px] font-[600] text-primary">
                NIRF Placement Report
              </h2>
              <p className="text-on-surface-variant font-[12px] leading-[16px] font-[600] font-label-sm mt-1">
                Academic Year 2025-26 • Engineering Category
              </p>
            </div>
            <span className="px-3 py-1 bg-secondary-fixed/20 text-on-secondary-fixed-variant rounded-full font-[600] font-label-sm text-[12px] leading-[16px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed"></span>{" "}
              Draft
            </span>
          </div>

          <div className="grid grid-cols-2 gap-6 mb-8 relative z-10 flex-grow">
            <div className="space-y-2">
              <label className="font-[600] font-label-sm text-[12px] leading-[16px] text-on-surface-variant uppercase tracking-wider">
                Total Students Graduating
              </label>
              <input
                className="w-full bg-[#F3F4F6] border-none text-primary font-[16px] leading-[24px] font-[400] font-body-md rounded-xl p-4 focus:ring-2 focus:ring-secondary-fixed transition-all"
                type="text"
                defaultValue="1,245"
              />
            </div>
            <div className="space-y-2">
              <label className="font-[600] font-label-sm text-[12px] leading-[16px] text-on-surface-variant uppercase tracking-wider">
                Total Placed
              </label>
              <input
                className="w-full bg-[#F3F4F6] border-none text-primary font-[16px] leading-[24px] font-[400] font-body-md rounded-xl p-4 focus:ring-2 focus:ring-secondary-fixed transition-all"
                type="text"
                defaultValue="1,120"
              />
            </div>
            <div className="space-y-2">
              <label className="font-[600] font-label-sm text-[12px] leading-[16px] text-on-surface-variant uppercase tracking-wider">
                Placement %
              </label>
              <div className="relative">
                <input
                  className="w-full bg-secondary-fixed/10 border-none text-on-secondary-fixed-variant font-[16px] leading-[24px] font-[400] font-body-md font-bold rounded-xl p-4 focus:ring-2 focus:ring-secondary-fixed transition-all"
                  type="text"
                  defaultValue="89.9"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-on-secondary-fixed-variant font-bold">
                  %
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="font-[600] font-label-sm text-[12px] leading-[16px] text-on-surface-variant uppercase tracking-wider">
                Median Salary (INR)
              </label>
              <input
                className="w-full bg-[#F3F4F6] border-none text-primary font-[16px] leading-[24px] font-[400] font-body-md rounded-xl p-4 focus:ring-2 focus:ring-secondary-fixed transition-all"
                type="text"
                defaultValue="14,50,000"
              />
            </div>
            <div className="space-y-2 col-span-2">
              <label className="font-[600] font-label-sm text-[12px] leading-[16px] text-on-surface-variant uppercase tracking-wider">
                Higher Studies Count
              </label>
              <input
                className="w-full bg-[#F3F4F6] border-none text-primary font-[16px] leading-[24px] font-[400] font-body-md rounded-xl p-4 focus:ring-2 focus:ring-secondary-fixed transition-all"
                type="text"
                defaultValue="85"
              />
            </div>
          </div>

          <div className="flex justify-end gap-4 mt-auto relative z-10 border-t border-outline-variant/30 pt-6">
            <button className="px-6 py-3 rounded-full font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-primary bg-surface-container hover:bg-surface-container-high transition-colors">
              Save Draft
            </button>
            <button className="px-8 py-3 rounded-full font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-on-tertiary bg-tertiary hover:opacity-90 transition-opacity flex items-center gap-2 shadow-lg pill-squeeze">
              <span className="material-symbols-outlined text-[18px]">
                picture_as_pdf
              </span>
              Generate PDF
            </button>
          </div>
        </div>

        {/* Right Column: Charts & History (Col Span 5) */}
        <div className="lg:col-span-5 flex flex-col gap-6 h-full">
          {/* KPI Card */}
          <div className="glass-card rounded-[24px] p-6 flex items-center justify-between">
            <div>
              <p className="font-[600] font-label-sm text-[12px] leading-[16px] text-on-surface-variant uppercase tracking-wider mb-1">
                Median Salary Trend
              </p>
              <p className="font-display-kpi text-[48px] leading-[56px] tracking-[-0.02em] font-[300] text-primary">
                ₹14.5
                <span className="text-2xl text-on-surface-variant">L</span>
              </p>
            </div>
            <div className="flex flex-col items-end">
              <span className="flex items-center gap-1 text-secondary font-[500] font-label-md bg-secondary-fixed/20 px-2 py-1 rounded-md mb-2">
                <span className="material-symbols-outlined text-[16px]">
                  trending_up
                </span>{" "}
                +12.5%
              </span>
              <div className="w-24 h-12 flex items-end justify-between gap-1">
                <div className="w-full bg-outline-variant/30 rounded-t-sm h-[30%]"></div>
                <div className="w-full bg-outline-variant/30 rounded-t-sm h-[45%]"></div>
                <div className="w-full bg-outline-variant/30 rounded-t-sm h-[60%]"></div>
                <div className="w-full bg-outline-variant/30 rounded-t-sm h-[80%]"></div>
                <div className="w-full bg-secondary-fixed rounded-t-sm h-full shadow-[0_0_10px_rgba(183,246,79,0.5)]"></div>
              </div>
            </div>
          </div>

          {/* Chart Card */}
          <div className="glass-card rounded-[24px] p-6 flex-grow">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-primary font-semibold">
                Placement % (5-Year)
              </h3>
              <button className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[20px]">
                  more_horiz
                </span>
              </button>
            </div>
            <div className="relative h-40 w-full mt-4">
              <div className="absolute bottom-0 w-full flex justify-between px-2 text-[10px] text-on-surface-variant">
                <span>&apos;21</span>
                <span>&apos;22</span>
                <span>&apos;23</span>
                <span>&apos;24</span>
                <span>&apos;25</span>
              </div>
              <svg
                className="absolute inset-0 w-full h-[85%] overflow-visible"
                preserveAspectRatio="none"
                viewBox="0 0 100 50"
              >
                <path
                  d="M0,40 C20,35 40,45 60,20 C80,-5 100,10 100,10"
                  fill="none"
                  stroke="#e5e2e1"
                  strokeDasharray="2,2"
                  strokeWidth="1.5"
                ></path>
                <path
                  d="M0,45 C20,40 40,35 60,15 C80,-5 100,5 100,5"
                  fill="none"
                  stroke="#000000"
                  strokeWidth="2.5"
                ></path>
                <circle cx="0" cy="45" fill="#000" r="3"></circle>
                <circle cx="25" cy="38" fill="#000" r="3"></circle>
                <circle cx="50" cy="28" fill="#000" r="3"></circle>
                <circle cx="75" cy="10" fill="#000" r="3"></circle>
                <circle
                  cx="100"
                  cy="5"
                  fill="#b7f64f"
                  r="5"
                  stroke="#000"
                  strokeWidth="2"
                ></circle>
                <path
                  d="M0,45 C20,40 40,35 60,15 C80,-5 100,5 100,5 L100,50 L0,50 Z"
                  fill="url(#gradient)"
                  opacity="0.1"
                ></path>
                <defs>
                  <linearGradient
                    id="gradient"
                    x1="0%"
                    x2="0%"
                    y1="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#b7f64f"></stop>
                    <stop offset="100%" stopColor="transparent"></stop>
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute right-0 top-0 -mt-2 bg-primary text-on-primary text-[10px] px-2 py-1 rounded-md shadow-[0px_15px_35px_rgba(0,0,0,0.08)] font-bold">
                89.9%
              </div>
            </div>
          </div>

          {/* History List */}
          <div className="glass-card rounded-[24px] p-6">
            <h3 className="font-[500] font-label-md text-[14px] leading-[20px] tracking-[0.01em] text-primary font-semibold mb-4">
              Recent Reports
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container transition-colors group cursor-pointer border border-transparent hover:border-outline-variant/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-secondary-fixed/20 flex items-center justify-center text-secondary">
                    <span className="material-symbols-outlined text-[16px]">
                      description
                    </span>
                  </div>
                  <div>
                    <p className="font-[600] font-label-sm text-[12px] leading-[16px] text-primary">
                      NIRF 2024 Final
                    </p>
                    <p className="text-[10px] text-on-surface-variant">
                      Oct 12, 2024 • by Admin
                    </p>
                  </div>
                </div>
                <button className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-full bg-surface text-primary flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">
                    download
                  </span>
                </button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container transition-colors group cursor-pointer border border-transparent hover:border-outline-variant/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px]">
                      description
                    </span>
                  </div>
                  <div>
                    <p className="font-[600] font-label-sm text-[12px] leading-[16px] text-primary">
                      Internal Q3 Review
                    </p>
                    <p className="text-[10px] text-on-surface-variant">
                      Sep 01, 2024 • by Dr. Smith
                    </p>
                  </div>
                </div>
                <button className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-full bg-surface text-primary flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">
                    download
                  </span>
                </button>
              </div>
            </div>
            <button className="w-full text-center mt-2 text-[12px] leading-[16px] font-[600] font-label-sm text-on-surface-variant hover:text-primary transition-colors py-2">
              View All History
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
