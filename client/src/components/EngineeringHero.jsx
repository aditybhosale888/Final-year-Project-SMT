const engineeringTools = [
  { branch: 'Computer', tool: 'CODE' },
  { branch: 'Mechanical', tool: 'CAD' },
  { branch: 'Civil', tool: 'PLAN' },
  { branch: 'Electrical', tool: 'AC / DC' },
  { branch: 'Electronics', tool: 'PCB' },
  { branch: 'Chemical', tool: 'LAB' },
];

export default function EngineeringHero() {
  return (
    <section aria-labelledby="engineering-hero-heading" className="mx-auto w-full max-w-xl">
      <div className="mb-5 flex items-center gap-3 sm:mb-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 text-indigo-600 shadow-lg shadow-indigo-950/10">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-6 w-6"
          >
            <path d="M4 19V5h16v14H4Z" />
            <path d="M8 9h8M8 12h5M8 15h3M16 12l1.5 1.5L20 11" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-bold tracking-[0.18em] text-slate-900">GPA AMBAD</p>
          <p className="text-xs text-slate-400">SMART ATTENDANCE</p>
        </div>
      </div>

      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">
        Engineering · Learning · Growth
      </p>
      <h1
        id="engineering-hero-heading"
        className="max-w-lg text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-5xl"
      >
        Build your future.
        <span className="block bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
          Be present for it.
        </span>
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
        One campus, many disciplines. Keep track of every class, every session, and every step
        forward.
      </p>

      <EngineeringIllustration />
    </section>
  );
}

function EngineeringIllustration() {
  return (
    <div className="mt-7 hidden sm:block">
      <div
        aria-hidden="true"
        className="engineering-board relative h-44 overflow-hidden rounded-[28px] border border-indigo-200 bg-indigo-50 sm:h-56"
      >
        <svg
          viewBox="0 0 520 240"
          fill="none"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <path
            className="engineering-trace"
            d="M18 45h92l34 34h80m276-43h-75l-32 32h-54M28 193h103l31-31h67m273 35h-85l-35-35h-45M91 15v39m343 131v40M187 18v41m147 125v41"
          />
          <circle className="engineering-node" cx="110" cy="45" r="4" />
          <circle className="engineering-node" cx="200" cy="79" r="4" />
          <circle className="engineering-node" cx="425" cy="36" r="4" />
          <circle className="engineering-node" cx="358" cy="68" r="4" />
          <circle className="engineering-node" cx="131" cy="193" r="4" />
          <circle className="engineering-node" cx="229" cy="162" r="4" />
          <circle className="engineering-node" cx="425" cy="197" r="4" />
          <circle className="engineering-node" cx="334" cy="162" r="4" />
        </svg>
        <div className="engineering-orbit absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-indigo-200 sm:h-44 sm:w-44" />
        <div className="engineering-core absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[26px] border border-indigo-200 bg-white shadow-[0_0_45px_rgba(79,70,229,0.12)] sm:h-28 sm:w-28">
          <span className="text-xl font-bold tracking-[0.14em] text-slate-900">GPA</span>
          <span className="mt-1 text-[9px] font-semibold tracking-[0.18em] text-indigo-600">CAMPUS</span>
        </div>
        <span className="engineering-float absolute left-[7%] top-[17%] rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-indigo-700">
          ENGINEERING
        </span>
        <span className="engineering-float engineering-float-delayed absolute bottom-[15%] right-[7%] rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-indigo-700">
          ATTENDANCE · LIVE
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        {engineeringTools.map(({ branch, tool }, index) => (
          <div
            key={branch}
            className="engineering-float rounded-xl border border-slate-200 bg-white px-2 py-2 text-center shadow-sm sm:px-3"
            style={{ animationDelay: `${index * 0.16}s` }}
          >
            <span className="block text-[9px] font-bold tracking-[0.18em] text-indigo-600">{tool}</span>
            <span className="mt-0.5 block truncate text-[10px] text-slate-400">{branch}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
