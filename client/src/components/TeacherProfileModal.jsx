import { useEffect, useState } from 'react';
import LoadingSpinner from './LoadingSpinner.jsx';
import {
  getTeacherProfileById,
  getTeacherProfilePhotoById,
} from '../services/api.js';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'TC';
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm text-slate-900">{value || 'Not provided'}</p>
    </div>
  );
}

export default function TeacherProfileModal({ teacherId, onClose }) {
  const [profile, setProfile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let createdPhotoUrl = '';

    async function load() {
      setLoading(true);
      setError('');
      setPhotoUrl('');
      setPhotoFailed(false);
      try {
        const { data } = await getTeacherProfileById(teacherId);
        if (!active) return;
        setProfile(data.profile);
        if (data.profile.profilePhoto) {
          const response = await getTeacherProfilePhotoById(teacherId);
          createdPhotoUrl = URL.createObjectURL(response.data);
          if (active) setPhotoUrl(createdPhotoUrl);
          else URL.revokeObjectURL(createdPhotoUrl);
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load teacher profile.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      if (createdPhotoUrl) URL.revokeObjectURL(createdPhotoUrl);
    };
  }, [teacherId]);

  useEffect(() => {
    if (!onClose) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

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
        aria-labelledby="teacher-profile-title"
        className="max-h-[90vh] w-[95%] max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <h2 id="teacher-profile-title" className="text-lg font-semibold text-slate-900">Teacher Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close teacher profile"
            className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            ×
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading teacher profile..." />
        ) : error ? (
          <div className="p-6">
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
          </div>
        ) : profile ? (
          <div className="space-y-6 p-5 sm:p-6">
            <div className="flex items-center gap-4">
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
              <div className="min-w-0">
                <h3 className="text-xl font-bold text-slate-900">{profile.fullName}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {profile.teacherId || 'Teacher ID not set'}
                  {profile.designation ? ` · ${profile.designation}` : ''}
                </p>
                <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {profile.department || 'Computer Engineering'}
                </span>
              </div>
            </div>

            <div className="grid gap-x-6 gap-y-5 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 sm:p-5">
              <Detail label="Qualification" value={profile.qualification} />
              <Detail label="Specialization" value={profile.specialization} />
              <Detail
                label="Experience"
                value={`${profile.experienceYears ?? 0} years`}
              />
              <Detail label="Email" value={profile.email} />
              <Detail label="Mobile Number" value={profile.mobileNumber} />
              <Detail label="Cabin / Staffroom Location" value={profile.cabinLocation} />
              <Detail label="Office Hours" value={profile.officeHours} />
              {profile.villageName ? <Detail label="Village / City" value={profile.villageName} /> : null}
            </div>

            <section>
              <h4 className="text-base font-semibold text-slate-900">Assigned Subjects & Classes</h4>
              {Array.isArray(profile.assignedSubjects) && profile.assignedSubjects.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.assignedSubjects.map((subject) => (
                    <span
                      key={subject.id}
                      className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm text-indigo-800"
                    >
                      <span className="font-semibold">{subject.code}</span>
                      <span>{subject.name}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">{subject.class}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">No subjects are currently assigned.</p>
              )}
            </section>
          </div>
        ) : null}
      </section>
    </div>
  );
}
