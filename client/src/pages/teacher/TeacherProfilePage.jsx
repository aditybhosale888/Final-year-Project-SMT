import { useEffect, useRef, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import DepartmentSelect from '../../components/ui/DepartmentSelect.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { teachersApi } from '../../services/api.js';

const editableFields = {
  fullName: '',
  email: '',
  department: 'Computer Engineering',
  mobileNumber: '',
  villageName: '',
  designation: '',
  qualification: '',
  specialization: '',
  experienceYears: 0,
  cabinLocation: '',
  officeHours: '',
};

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'TC';
}

function profileFields(profile) {
  return Object.fromEntries(
    Object.keys(editableFields).map((field) => [
      field,
      field === 'department'
        ? profile?.department || editableFields.department
        : profile?.[field] ?? editableFields[field],
    ])
  );
}

export default function TeacherProfilePage() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(editableFields);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [mobileError, setMobileError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const { data } = await teachersApi.getProfile();
        if (!active) return;
        setProfile(data.profile);
        setForm(profileFields(data.profile));
        if (data.profile.profilePhoto) {
          const response = await teachersApi.getProfilePhoto();
          const nextPhotoUrl = URL.createObjectURL(response.data);
          if (active) setPhotoUrl(nextPhotoUrl);
          else URL.revokeObjectURL(nextPhotoUrl);
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Failed to load teacher profile.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === 'mobileNumber') setMobileError('');
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG, or WEBP image.');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be 2 MB or smaller.');
      event.target.value = '';
      return;
    }
    setError('');
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (form.mobileNumber && !/^\d{10}$/.test(form.mobileNumber)) {
      setMobileError('Mobile number must be exactly 10 digits.');
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([field, value]) => formData.append(field, String(value)));
    if (photoFile) formData.append('profilePhoto', photoFile);

    setSaving(true);
    try {
      const { data } = await teachersApi.updateProfile(formData);
      setProfile(data.profile);
      setForm(profileFields(data.profile));
      setPhotoFile(null);
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview('');
      }
      if (photoFile && data.profile.profilePhoto) {
        const response = await teachersApi.getProfilePhoto();
        const nextPhotoUrl = URL.createObjectURL(response.data);
        setPhotoUrl((current) => {
          if (current) URL.revokeObjectURL(current);
          return nextPhotoUrl;
        });
      }
      await refreshUser();
      setSuccess('Teacher profile updated successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Failed to update teacher profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading teacher profile..." />;

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" subtitle="Manage your faculty details and profile photo." />
      {error ? <Alert message={error} onClose={() => setError('')} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess('')} /> : null}

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="h-fit">
          <h2 className="text-lg font-semibold text-slate-900">Faculty Identity</h2>
          <div className="mt-6 flex flex-col items-center text-center">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-indigo-100 text-3xl font-bold text-indigo-700 shadow-md">
              {photoPreview || photoUrl ? (
                <img
                  src={photoPreview || photoUrl}
                  alt={profile?.fullName || 'Teacher'}
                  className="h-full w-full object-cover"
                />
              ) : initials(profile?.fullName)}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoChange}
            />
            <Button
              type="button"
              variant="secondary"
              className="mt-4"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload / Change Photo
            </Button>
          </div>
          <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
            <IdentityField label="Teacher ID" value={profile?.teacherId} />
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-slate-900">Faculty Details</h2>
          <p className="mt-1 text-sm text-slate-500">Update your contact and professional information.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full Name" className="sm:col-span-2">
                <input
                  className="ios-input"
                  autoComplete="name"
                  required
                  value={form.fullName}
                  onChange={(event) => setField('fullName', event.target.value)}
                />
              </Field>
              <Field label="Email">
                <input
                  className="ios-input"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) => setField('email', event.target.value)}
                />
              </Field>
              <Field label="Department">
                <DepartmentSelect
                  className="ios-input"
                  value={form.department}
                  onChange={(event) => setField('department', event.target.value)}
                />
              </Field>
              <Field label="Mobile Number" error={mobileError}>
                <input
                  className="ios-input"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobileNumber}
                  onChange={(event) => setField('mobileNumber', event.target.value)}
                  placeholder="10-digit mobile number"
                />
              </Field>
              <Field label="Village / City Name">
                <input
                  className="ios-input"
                  value={form.villageName}
                  onChange={(event) => setField('villageName', event.target.value)}
                />
              </Field>
              <Field label="Designation">
                <input
                  className="ios-input"
                  value={form.designation}
                  onChange={(event) => setField('designation', event.target.value)}
                  placeholder="Lecturer, Assistant Professor"
                />
              </Field>
              <Field label="Qualification">
                <input
                  className="ios-input"
                  value={form.qualification}
                  onChange={(event) => setField('qualification', event.target.value)}
                />
              </Field>
              <Field label="Specialization">
                <input
                  className="ios-input"
                  value={form.specialization}
                  onChange={(event) => setField('specialization', event.target.value)}
                />
              </Field>
              <Field label="Experience (Years)">
                <input
                  className="ios-input"
                  type="number"
                  min="0"
                  step="1"
                  value={form.experienceYears}
                  onChange={(event) => setField('experienceYears', event.target.value)}
                />
              </Field>
              <Field label="Cabin / Staffroom Location">
                <input
                  className="ios-input"
                  value={form.cabinLocation}
                  onChange={(event) => setField('cabinLocation', event.target.value)}
                />
              </Field>
              <Field label="Office Hours">
                <input
                  className="ios-input"
                  value={form.officeHours}
                  onChange={(event) => setField('officeHours', event.target.value)}
                  placeholder="Mon-Fri, 10:00 AM - 4:00 PM"
                />
              </Field>
            </div>
            <div className="flex justify-end border-t border-slate-200 pt-5">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-slate-900">Assigned Subjects & Classes</h2>
        {profile?.assignedSubjects?.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {profile.assignedSubjects.map((subject) => (
              <span
                key={subject.id}
                className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm text-indigo-800"
              >
                <span className="font-semibold">{subject.code}</span>
                <span>{subject.name}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                  {subject.class}
                </span>
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No subjects are currently assigned.</p>
        )}
      </Card>
    </div>
  );
}

function IdentityField({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-900">{value || 'Not set'}</p>
    </div>
  );
}

function Field({ label, error, className = '', children }) {
  return (
    <label className={`block text-sm font-medium text-slate-700 ${className}`}>
      {label}
      <div className="mt-1">{children}</div>
      {error ? <p className="mt-1 text-sm font-medium text-red-500">{error}</p> : null}
    </label>
  );
}
