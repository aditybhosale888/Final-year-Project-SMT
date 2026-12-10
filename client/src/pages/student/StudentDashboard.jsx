import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { attendanceApi, studentApi } from '../../services/api.js';

function remainingTime(expiresAt, now) {
  const seconds = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} remaining`;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [liveLectures, setLiveLectures] = useState([]);
  const [liveError, setLiveError] = useState('');
  const [liveLoading, setLiveLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const studentId = user.studentId || 'me';
        const res = await attendanceApi.student(studentId);
        if (mounted) setData(res.data);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [user.studentId]);

  useEffect(() => {
    let mounted = true;
    async function loadLiveLectures() {
      try {
        const { data: lectures } = await studentApi.liveLectures();
        if (mounted) {
          setLiveLectures(Array.isArray(lectures) ? lectures : []);
          setLiveError('');
        }
      } catch (err) {
        if (mounted) setLiveError(err.message);
      } finally {
        if (mounted) setLiveLoading(false);
      }
    }
    loadLiveLectures();
    const pollId = setInterval(loadLiveLectures, 15000);
    const timerId = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      mounted = false;
      clearInterval(pollId);
      clearInterval(timerId);
    };
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <Alert message={error} />;

  const stats = data?.stats || {};
  const bySubject = Array.isArray(data?.bySubject) ? data.bySubject : [];
  const statCards = [
    ['Overall attendance', `${stats.percentage ?? 0}%`],
    ['Sessions attended', stats.presentCount ?? 0],
    ['Today', stats.markedToday ? 'Present' : 'Not marked', stats.markedToday?.subject?.name],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user.name}`}
        subtitle="Your attendance, live lectures, and updates."
      />

      <div className="flex w-fit max-w-full gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist" aria-label="Student dashboard views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => setActiveTab('overview')}
          className={`min-h-10 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === 'overview' ? 'bg-[#4F46E5] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'live'}
          onClick={() => setActiveTab('live')}
          className={`flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === 'live' ? 'bg-[#4F46E5] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Live Lectures
          {liveLectures.length > 0 ? (
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
              <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
              {liveLectures.length}
            </span>
          ) : null}
        </button>
      </div>

      {stats.lowAttendanceWarning && activeTab === 'overview' && (
        <Alert
          type="warning"
          message="Low attendance — your overall attendance is below 75%."
        />
      )}

      {activeTab === 'overview' ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {statCards.map(([label, value, sub]) => (
              <StatCard key={label} label={label} value={value} sub={sub} />
            ))}
          </div>
          <Card>
            <h3 className="text-lg font-semibold text-slate-900">Subject attendance</h3>
            {bySubject.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">No attendance records yet.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {bySubject.map((row) => (
                  <li
                    key={row.subject._id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                  >
                    <span className="min-w-0 break-words text-slate-800">
                      {row.subject.name}{' '}
                      <span className="text-slate-500">({row.subject.code})</span>
                    </span>
                    <span className="shrink-0 text-base font-semibold text-slate-900">{row.percentage}%</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : (
        <section role="tabpanel" aria-label="Live lectures" className="space-y-4">
          {liveError ? <Alert message={liveError} /> : null}
          {liveLoading ? <LoadingSpinner /> : liveLectures.length === 0 ? (
            <Card className="py-12 text-center">
              <p className="text-lg font-semibold text-slate-900">No live lectures right now</p>
              <p className="mt-2 text-sm text-slate-600">Active classes for your department and year will appear here.</p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {liveLectures.map((lecture) => (
                <article key={lecture._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-semibold text-slate-900">{lecture.subject?.name}</h3>
                      <p className="mt-1 text-sm text-slate-500">{lecture.subject?.code} · Sem {lecture.subject?.semester}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold tracking-wide text-emerald-700">
                      <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
                      LIVE
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-slate-500">Teacher</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">{lecture.teacher?.fullName || 'Teacher'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Room</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">{lecture.roomNumber}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-sm font-medium text-slate-600">{remainingTime(lecture.expiresAt, now)}</span>
                    {lecture.alreadyMarked ? (
                      <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-semibold text-emerald-800">
                        Attendance Marked
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate('/student/scan')}
                        className="min-h-10 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]"
                      >
                        Scan QR
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function StatCard({ label, value, sub }) {
  const isToday = label === 'Today';
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      {isToday ? (
        <p className="mt-2">
          <span className={`status-badge ${value === 'Present' ? 'status-present' : 'status-unknown'}`}>
            {value}
          </span>
        </p>
      ) : (
        <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      )}
      {sub && <p className="mt-1 text-xs text-slate-600">{sub}</p>}
    </Card>
  );
}
