import { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { getStudentProfile, studentsApi, updateStudentProfile } from '../../services/api.js';

const emptyPersonalDetails = {
  mobileNumber: '',
  parentMobileNumber: '',
  villageName: '',
  address: '',
  dateOfBirth: '',
  gender: '',
  bloodGroup: '',
};

export default function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyPersonalDetails);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const { data } = await getStudentProfile();
        if (!active) return;
        const nextProfile = data.profile;
        setProfile(nextProfile);
        setForm({
          mobileNumber: nextProfile.mobileNumber || '',
          parentMobileNumber: nextProfile.parentMobileNumber || '',
          villageName: nextProfile.villageName || '',
          address: nextProfile.address || '',
          dateOfBirth: nextProfile.dateOfBirth || '',
          gender: nextProfile.gender || '',
          bloodGroup: nextProfile.bloodGroup || '',
        });

        if (nextProfile.profilePhoto) {
          try {
            const { data: photoBlob } = await studentsApi.getProfilePhoto();
            if (active) {
              setPhotoUrl(URL.createObjectURL(photoBlob));
              setPhotoFailed(false);
            }
          } catch (photoError) {
            if (active) setError(photoError.message || 'Unable to load profile photo.');
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load student profile');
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
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrors((current) => ({ ...current, profilePhoto: 'Choose a JPG, PNG, or WEBP image.' }));
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((current) => ({ ...current, profilePhoto: 'Profile photo must be 2 MB or smaller.' }));
      event.target.value = '';
      return;
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoFailed(false);
    setErrors((current) => ({ ...current, profilePhoto: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    if (form.mobileNumber && !/^\d{10}$/.test(form.mobileNumber)) {
      nextErrors.mobileNumber = 'Mobile number must be exactly 10 digits.';
    }
    if (form.parentMobileNumber && !/^\d{10}$/.test(form.parentMobileNumber)) {
      nextErrors.parentMobileNumber = 'Parent / guardian mobile number must be exactly 10 digits.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSuccess('');
    setError('');
    if (!validate()) return;

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    if (photoFile) formData.append('profilePhoto', photoFile);

    setSaving(true);
    try {
      const { data } = await updateStudentProfile(formData);
      setProfile(data.profile);
      setForm({
        mobileNumber: data.profile.mobileNumber || '',
        parentMobileNumber: data.profile.parentMobileNumber || '',
        villageName: data.profile.villageName || '',
        address: data.profile.address || '',
        dateOfBirth: data.profile.dateOfBirth || '',
        gender: data.profile.gender || '',
        bloodGroup: data.profile.bloodGroup || '',
      });
      setPhotoFile(null);
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview('');
      }
      if (data.profile.profilePhoto) {
        try {
          const { data: photoBlob } = await studentsApi.getProfilePhoto();
          setPhotoUrl((current) => {
            if (current) URL.revokeObjectURL(current);
            return URL.createObjectURL(photoBlob);
          });
          setPhotoFailed(false);
        } catch (photoError) {
          setPhotoUrl('');
          setPhotoFailed(true);
          setError(photoError.message || 'Profile saved, but the photo could not be loaded.');
        }
      }
      setSuccess('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Failed to update student profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm font-medium text-slate-500">
        Loading student profile...
      </div>
    );
  }

  const initials = (profile?.fullName || 'Student')
    .split(' ')
    .map((name) => name[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const cancelEditing = () => {
    setForm({
      mobileNumber: profile?.mobileNumber || '',
      parentMobileNumber: profile?.parentMobileNumber || '',
      villageName: profile?.villageName || '',
      address: profile?.address || '',
      dateOfBirth: profile?.dateOfBirth || '',
      gender: profile?.gender || '',
      bloodGroup: profile?.bloodGroup || '',
    });
    setPhotoFile(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview('');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    setPhotoFailed(false);
    setErrors({});
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" subtitle="Review your academic identity and manage personal details." />
      {error ? <Alert message={error} onClose={() => setError('')} /> : null}
      {success ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {success}
        </div>
      ) : null}

      <Card>
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-indigo-50 bg-indigo-100 text-2xl font-bold text-indigo-700">
              {!photoFailed && (photoPreview || photoUrl) ? (
                <img
                  src={photoPreview || photoUrl}
                  alt={profile?.fullName || 'Student'}
                  onError={() => setPhotoFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : initials}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold text-slate-900">{profile?.fullName}</h2>
              <p className="mt-1 text-sm text-slate-500">{profile?.rollNumber || 'Roll number not set'}</p>
            </div>
          </div>
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Edit profile"
              title="Edit profile"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#4F46E5] transition hover:bg-[#EEF2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
            >
              <Pencil aria-hidden="true" className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        {editing ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5 border-t border-slate-200 pt-5">
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handlePhotoChange}
              />
              <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                Upload / Change Photo
              </Button>
              {errors.profilePhoto ? <p className="mt-2 text-sm font-medium text-red-600">{errors.profilePhoto}</p> : null}
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Mobile Number" error={errors.mobileNumber}>
                <input
                  className="ios-input"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobileNumber}
                  onChange={(event) => setField('mobileNumber', event.target.value)}
                  placeholder="10-digit mobile number"
                />
              </Field>
              <Field label="Parent / Guardian Mobile Number" error={errors.parentMobileNumber}>
                <input
                  className="ios-input"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.parentMobileNumber}
                  onChange={(event) => setField('parentMobileNumber', event.target.value)}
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
              <Field label="Date of Birth">
                <input
                  className="ios-input"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(event) => setField('dateOfBirth', event.target.value)}
                />
              </Field>
              <Field label="Gender">
                <select
                  className="ios-input"
                  value={form.gender}
                  onChange={(event) => setField('gender', event.target.value)}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </Field>
              <Field label="Blood Group">
                <select
                  className="ios-input"
                  value={form.bloodGroup}
                  onChange={(event) => setField('bloodGroup', event.target.value)}
                >
                  <option value="">Select blood group</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
              </Field>
              <Field label="Full Address" className="md:col-span-2">
                <textarea
                  className="ios-input min-h-[112px] resize-y"
                  value={form.address}
                  onChange={(event) => setField('address', event.target.value)}
                />
              </Field>
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 pt-5 sm:flex-row">
              <Button type="button" variant="secondary" onClick={cancelEditing} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#4F46E5] hover:bg-[#4338CA]">
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-6 grid gap-x-6 gap-y-5 border-t border-slate-200 pt-5 sm:grid-cols-2 lg:grid-cols-3">
            <IdentityField label="Department" value={profile?.department || 'Computer Engineering'} />
            <IdentityField label="Year" value={profile?.class} />
            <IdentityField label="Semester" value={profile?.semester ? `Semester ${profile.semester}` : ''} />
            <IdentityField label="Email" value={profile?.email} />
            <IdentityField label="Mobile Number" value={profile?.mobileNumber} />
            <IdentityField label="Parent Mobile" value={profile?.parentMobileNumber} />
            <IdentityField label="Village / City" value={profile?.villageName} />
            <IdentityField label="Date of Birth" value={profile?.dateOfBirth ? new Date(`${profile.dateOfBirth}T00:00:00`).toLocaleDateString() : ''} />
            <IdentityField label="Gender" value={profile?.gender} />
            <IdentityField label="Blood Group" value={profile?.bloodGroup} />
            <IdentityField label="Address" value={profile?.address} className="sm:col-span-2 lg:col-span-3" />
          </div>
        )}
      </Card>
    </div>
  );
}

function IdentityField({ label, value, className = '' }) {
  return (
    <div className={className}>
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
