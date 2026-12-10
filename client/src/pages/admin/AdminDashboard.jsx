import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { reportsApi } from '../../services/api.js';

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsApi
      .overview()
      .then((res) => setOverview(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <Alert message={error} />;

  const chartData = (overview.classes || []).map((cls) => ({
    name: cls,
    below75: overview.studentsBelow75.filter((s) => s.class === cls).length,
  }));

  const cards = [
    ['Total students', overview.totalStudents],
    ['Total teachers', overview.totalTeachers ?? '—'],
    ['Total subjects', overview.totalSubjects ?? '—'],
    ["Today's attendance", overview.todayAttendance ?? '—'],
    ['Average attendance', `${overview.averageAttendance ?? 0}%`],
    ['Students below 75%', overview.studentsBelow75.length],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Admin overview</h2>
        <p className="mt-1 text-sm text-slate-500">Attendance summary across your classes.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <Card key={label} label={label} value={value} />
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-semibold text-slate-900">Students below 75% attendance</h3>
        {overview.studentsBelow75.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No students below threshold.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-sm text-slate-700">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-2">Name</th>
                  <th>Class</th>
                  <th>%</th>
                </tr>
              </thead>
              <tbody>
                {overview.studentsBelow75.map((row) => (
                  <tr key={row.student._id} className="border-t border-slate-200 transition-colors hover:bg-slate-50">
                    <td className="py-2">{row.student.name}</td>
                    <td>{row.class}</td>
                    <td className="font-semibold text-rose-600">{row.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="h-72 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 font-semibold text-slate-900">Low attendance count by class</h3>
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={chartData}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={{ stroke: '#cbd5e1' }} />
            <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={{ stroke: '#cbd5e1' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                color: '#0f172a',
                boxShadow: '0 8px 24px rgb(15 23 42 / 0.08)',
              }}
              cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
            />
            <Bar dataKey="below75" fill="#ef4444" radius={[6, 6, 0, 0]} name="Below 75%" />
          </BarChart>
        </ResponsiveContainer>
      </section>
    </div>
  );
}

function Card({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
