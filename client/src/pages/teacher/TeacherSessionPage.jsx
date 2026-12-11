import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { COMPUTER_CLASSES } from '../../components/ui/ClassSelect.jsx';
import { sessionsApi, teachersApi } from '../../services/api.js';
import StudentProfileModal from '../../components/StudentProfileModal.jsx';
import HoldToConfirm from '../../components/ui/hold-to-confirm.jsx';

function useCountdown(expiresAt) {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!expiresAt) return undefined;
    const tick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      setRemaining(Math.max(0, Math.floor(ms / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  return { remaining, label: `${mm}:${ss}` };
}

export default function TeacherSessionPage() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [duration, setDuration] = useState(15);
  const [session, setSession] = useState(null);
  const [qrPayload, setQrPayload] = useState('');
  const [present, setPresent] = useState([]);
  const [error, setError] = useState('');
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [creating, setCreating] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [savedSummary, setSavedSummary] = useState(null);
  const [profileStudentId, setProfileStudentId] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');

  const countdown = useCountdown(session?.expiresAt);

  useEffect(() => {
    teachersApi.assignedSubjects()
      .then(({ data }) => setSubjects(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoadingSubjects(false));
  }, []);

  const refreshPresent = useCallback(async (sessionId) => {
    try {
      const { data } = await sessionsApi.attendance(sessionId);
      setPresent(data.records || []);
    } catch {
      // Session attendance is refreshed again on the next polling interval.
    }
  }, []);

  useEffect(() => {
    if (!session?._id || session.status !== 'active') return undefined;
    refreshPresent(session._id);
    const id = setInterval(() => refreshPresent(session._id), 5000);
    return () => clearInterval(id);
  }, [session, refreshPresent]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setCreating(true);
    try {
      const { data } = await sessionsApi.create({
        subjectId,
        roomNumber: roomNumber.trim(),
        durationMinutes: Number(duration),
      });
      setSession(data.session);
      setQrPayload(data.qrPayload);
      setPresent([]);
      setSavedSummary(null);
      setSetupOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleClose = async () => {
    if (!session) return;
    setError('');
    try {
      const { data } = await sessionsApi.close(session._id);
      setSavedSummary(data);
      setSession(null);
      setQrPayload('');
      setPresent([]);
      setSubjectId('');
      setRoomNumber('');
    } catch (err) {
      setError(err.message);
    }
  };

  const visiblePresent = present.filter((row) => {
    const query = studentSearch.trim().toLowerCase();
    const matchesSearch = !query ||
      row.student?.name?.toLowerCase().includes(query) ||
      row.student?.rollNumber?.toLowerCase().includes(query);
    const matchesClass = !studentClassFilter || row.student?.class === studentClassFilter;
    return matchesSearch && matchesClass;
  });

  if (loadingSubjects) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Attendance session</h2>
        <p className="mt-1 text-sm text-slate-600">Create a room-specific QR attendance session.</p>
      </div>
      <Alert message={error} onClose={() => setError('')} />

      {savedSummary ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Attendance saved for {savedSummary.subject?.name || 'the session'} in Room {savedSummary.roomNumber}. {savedSummary.totalPresent} {savedSummary.totalPresent === 1 ? 'student' : 'students'} saved.
        </div>
      ) : null}

      {!session ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Start a QR session</h3>
              <p className="mt-1 text-sm text-slate-600">Choose an assigned subject, room, and session time.</p>
            </div>
            <button
              type="button"
              onClick={() => setSetupOpen(true)}
              disabled={subjects.length === 0}
              className="min-h-11 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate QR
            </button>
          </div>
          {subjects.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">No subjects are assigned to your account.</p>
          ) : null}
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm sm:p-6">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-slate-900">{session.subject?.name}</h3>
              <p className="text-sm text-slate-600">{session.subject?.code} · {session.class} · Room {session.roomNumber}</p>
              <p className="text-xs text-slate-500">Status: <span className="capitalize">{session.status}</span></p>
            </div>
            {session.status === 'active' ? (
              <>
                <p className={`mt-4 font-mono text-3xl font-bold ${countdown.remaining ? 'text-[#4F46E5]' : 'text-[#EF4444]'}`}>
                  {countdown.label}
                </p>
                <div className="mt-4 inline-block rounded-xl border border-slate-200 bg-white p-4">
                  <QRCodeSVG value={qrPayload} size={220} level="M" includeMargin className="h-auto max-w-full" />
                </div>
                <HoldToConfirm
                  type="button"
                  onClick={handleClose}
                  className="mt-5 min-h-11 w-full rounded-lg bg-[#EF4444] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600 sm:w-auto"
                >
                  <span className="relative z-10">Exit &amp; Save Attendance</span>
                </HoldToConfirm>
              </>
            ) : null}
          </section>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h3 className="font-semibold text-slate-900">Present students ({present.length})</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input
                type="search"
                aria-label="Search students by name or roll number"
                placeholder="Search by name or roll number"
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
                className="ios-input"
              />
              <select
                aria-label="Filter students by class"
                value={studentClassFilter}
                onChange={(event) => setStudentClassFilter(event.target.value)}
                className="ios-input"
              >
                <option value="">All classes</option>
                {COMPUTER_CLASSES.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            {visiblePresent.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600">
                {present.length === 0 ? 'Waiting for scans...' : 'No students match the current filters.'}
              </p>
            ) : (
              <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto">
                {visiblePresent.map((row) => (
                  <li key={row._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{row.student?.name}</p>
                      <p className="text-sm text-slate-500">{row.student?.rollNumber}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const userId = row.student?.user?._id || row.student?.user;
                        if (userId) setProfileStudentId(userId);
                        else setError('Student account profile is unavailable.');
                      }}
                      className="shrink-0 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      View
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {setupOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-setup-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6"
          >
            <h3 id="session-setup-title" className="text-xl font-semibold text-slate-900">Start QR Session</h3>
            <p className="mt-1 text-sm text-slate-600">Session details are shown to students while the QR is live.</p>
            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label htmlFor="assigned-subject" className="mb-1 block text-sm font-medium text-slate-700">Assigned subject</label>
                <select
                  id="assigned-subject"
                  required
                  value={subjectId}
                  onChange={(event) => setSubjectId(event.target.value)}
                  className="ios-input"
                >
                  <option value="">Select a subject</option>
                  {subjects.map((subject) => (
                    <option key={subject._id} value={subject._id}>
                      {subject.name} ({subject.class} - Sem {subject.semester})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="room-number" className="mb-1 block text-sm font-medium text-slate-700">Room number</label>
                <input
                  id="room-number"
                  type="text"
                  required
                  maxLength={100}
                  placeholder="Room 204 or Computer Lab 1"
                  value={roomNumber}
                  onChange={(event) => setRoomNumber(event.target.value)}
                  className="ios-input"
                />
              </div>
              <div>
                <label htmlFor="session-duration" className="mb-1 block text-sm font-medium text-slate-700">Duration / time</label>
                <select
                  id="session-duration"
                  value={duration}
                  onChange={(event) => setDuration(Number(event.target.value))}
                  className="ios-input"
                >
                  {[5, 10, 15, 30, 60].map((minutes) => (
                    <option key={minutes} value={minutes}>{minutes} mins</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSetupOpen(false)}
                  className="min-h-11 rounded-lg bg-[#F1F5F9] px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Cancel
                </button>
                <HoldToConfirm
                  type="submit"
                  disabled={creating || !subjectId || !roomNumber.trim()}
                  className="min-h-11 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="relative z-10">{creating ? 'Starting...' : 'Start & Generate QR'}</span>
                </HoldToConfirm>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {profileStudentId ? (
        <StudentProfileModal
          studentId={profileStudentId}
          onClose={() => setProfileStudentId('')}
        />
      ) : null}
    </div>
  );
}
