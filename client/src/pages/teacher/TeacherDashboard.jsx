import { Link } from 'react-router-dom';

export default function TeacherDashboard() {
  const items = [
    {
      to: '/teacher/session',
      title: 'Create session',
      desc: 'Generate expiring QR for students',
      className: 'rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-slate-900 transition hover:bg-indigo-100 sm:p-6',
    },
    {
      to: '/teacher/reports',
      title: 'Reports',
      desc: 'View class and subject attendance',
      className: 'rounded-xl border border-slate-200 bg-white p-5 text-slate-900 transition hover:bg-slate-50 sm:p-6',
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-white">Teacher dashboard</h2>
      <p className="text-white/70">Start an attendance session and display a QR code for your class.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map(({ to, title, desc, className }) => (
          <Link key={title} to={to} className={className}>
            <h3 className="font-semibold text-white">{title}</h3>
            <p className="mt-1 text-sm text-white/70">{desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
