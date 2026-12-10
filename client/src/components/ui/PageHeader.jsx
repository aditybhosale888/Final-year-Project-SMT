export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-slate-500 sm:text-base">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
