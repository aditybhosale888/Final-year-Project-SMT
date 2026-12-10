export default function LoadingSpinner({ fullScreen, label = 'Loading...' }) {
  const wrap = fullScreen
    ? 'min-h-screen flex items-center justify-center'
    : 'py-12 flex justify-center';
  return (
    <div className={wrap}>
      <div className="glass-panel flex flex-col items-center gap-3 px-8 py-6">
        <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-slate-200 border-t-indigo-600" />
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}
