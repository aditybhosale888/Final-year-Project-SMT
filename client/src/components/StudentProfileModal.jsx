import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import {
  adminApi,
  getStudentProfileById,
  getStudentProfilePhotoById,
} from '../services/api.js';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'ST';
}

function Detail({ label, value, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm text-slate-900">{value || 'Not provided'}</p>
    </div>
  );
}

function displayDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

function statusStyle(status) {
  if (status === 'approved') return 'bg-emerald-100 text-emerald-700';
  if (status === 'rejected') return 'bg-rose-100 text-rose-700';
  return 'bg-amber-100 text-amber-800';
}

export default function StudentProfileModal({ studentId, onClose }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [idCardUrl, setIdCardUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [idCardLoading, setIdCardLoading] = useState(false);
  const [error, setError] = useState('');
  const [idCardError, setIdCardError] = useState('');

  useEffect(() => {
    let active = true;
    let createdPhotoUrl = '';

    async function load() {
      setLoading(true);
      setError('');
      setPhotoFailed(false);
      try {
        const { data } = await getStudentProfileById(studentId);
        if (!active) return;
        setProfile(data.profile);
        if (data.profile.profilePhoto) {
          const response = await getStudentProfilePhotoById(studentId);
          createdPhotoUrl = URL.createObjectURL(response.data);
          if (active) setPhotoUrl(createdPhotoUrl);
          else URL.revokeObjectURL(createdPhotoUrl);
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load student profile.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      if (createdPhotoUrl) URL.revokeObjectURL(createdPhotoUrl);
    };
  }, [studentId]);

  useEffect(() => {
    if (!onClose) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => () => {
    if (idCardUrl) URL.revokeObjectURL(idCardUrl);
  }, [idCardUrl]);

  const showIdCard = async () => {
    setIdCardLoading(true);
    setIdCardError('');
    try {
      const { data } = await adminApi.studentIdCard(profile.id);
      setIdCardUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(data);
      });
    } catch (requestError) {
      setIdCardError(requestError.message || 'Unable to load college ID card.');
    } finally {
      setIdCardLoading(false);
    }
  };

  const attendance = profile?.attendance;
  const attendanceStyle =
    attendance && attendance.overallPercentage >= 75
      ? 'bg-emerald-100 text-emerald-700'
      : 'bg-rose-100 text-rose-700';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-profile-title"
        className="max-h-[95dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <h2 id="student-profile-title" className="text-lg font-semibold text-slate-900">Student Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student profile"
            className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            ×
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading student profile..." />
        ) : error ? (
          <div className="p-6">
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
          </div>
        ) : profile ? (
          <div className="space-y-6 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow">
                {photoUrl && !photoFailed ? (
                  <img
                    src={photoUrl}
                    alt={profile.fullName}
                    onError={() => setPhotoFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials(profile.fullName)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-xl font-bold text-slate-900">{profile.fullName}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {profile.rollNumber || '—'} <span className="mx-1 text-slate-300">·</span>
                  {profile.class || 'Class not set'} <span className="mx-1 text-slate-300">·</span>
                  {profile.semester ? `Semester ${profile.semester}` : 'Semester not set'}
                </p>
                <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(profile.accountStatus)}`}>
                  {profile.accountStatus || 'approved'}
                </span>
              </div>
              {user?.role === 'admin' ? (
                <button
                  type="button"
                  onClick={showIdCard}
                  disabled={idCardLoading}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {idCardLoading ? 'Loading ID Card...' : 'View College ID Card'}
                </button>
              ) : null}
            </div>

            {idCardError ? <p role="alert" className="text-sm text-rose-600">{idCardError}</p> : null}
            {idCardUrl ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-800">College ID Card</p>
                  <button type="button" onClick={() => setIdCardUrl('')} className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
                    Hide
                  </button>
                </div>
                <img src={idCardUrl} alt="Student college ID card" className="mx-auto max-h-80 rounded-lg object-contain" />
              </div>
            ) : null}

            <div className="grid gap-x-6 gap-y-5 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 sm:p-5">
              <Detail label="Email" value={profile.email} />
              <Detail label="Mobile Number" value={profile.mobileNumber} />
              <Detail label="Parent / Guardian Mobile" value={profile.parentMobileNumber} />
              <Detail label="Village / City" value={profile.villageName} />
              <Detail label="Full Address" value={profile.address} className="sm:col-span-2" />
              <Detail label="Date of Birth" value={displayDate(profile.dateOfBirth)} />
              <Detail label="Gender" value={profile.gender} />
              <Detail label="Blood Group" value={profile.bloodGroup} />
              <Detail label="Account Created" value={displayDate(profile.createdAt)} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Overall Attendance</p>
                {attendance ? (
                  <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-sm font-bold ${attendanceStyle}`}>
                    {attendance.overallPercentage}%
                  </span>
                ) : (
                  <p className="mt-1 text-sm text-slate-500">Unavailable</p>
                )}
              </div>
              {attendance ? (
                <Detail
                  label="Sessions Attended"
                  value={`${attendance.attendedSessions} / ${attendance.totalSessions}`}
                />
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
