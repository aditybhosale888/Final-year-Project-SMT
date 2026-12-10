import { useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { attendanceApi } from '../../services/api.js';

export default function StudentHistoryPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await attendanceApi.student(user.studentId || 'me');
        setRecords(Array.isArray(res.data?.records) ? res.data.records : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user.studentId]);

  if (loading) return <LoadingSpinner />;
  if (error) return <Alert message={error} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance History" subtitle="Review your recent attendance records." />
      {records.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">No attendance records yet.</p>
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="min-w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Marked at</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r._id} className="border-t border-slate-100">
                  <td className="px-4 py-3">{new Date(r.date).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{r.subject?.name}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3">{new Date(r.markedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const variant = ['present', 'absent', 'late', 'excused'].includes(normalized)
    ? normalized
    : 'unknown';

  return <span className={`status-badge status-${variant}`}>{status}</span>;
}
