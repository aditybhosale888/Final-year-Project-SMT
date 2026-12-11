import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Alert from '../components/Alert.jsx';
import EngineeringHero from '../components/EngineeringHero.jsx';
import Button from '../components/ui/Button.jsx';
import ClassSelect from '../components/ui/ClassSelect.jsx';
import DepartmentSelect from '../components/ui/DepartmentSelect.jsx';
import SemesterSelect from '../components/ui/SemesterSelect.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const maxIdCardSize = 5 * 1024 * 1024;
const allowedIdCardTypes = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['image/webp', ['.webp']],
]);

export default function RegisterPage() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    rollNumber: '',
    department: 'Computer Engineering',
    semester: '',
    class: '',
  });
  const [idCard, setIdCard] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!idCard) {
      setPreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(idCard);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [idCard]);

  if (user) {
    const home = user.role === 'admin'
      ? '/admin/dashboard'
      : user.role === 'teacher'
        ? '/teacher/dashboard'
        : '/student/dashboard';
    return <Navigate to={home} replace />;
  }

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const chooseIdCard = (file) => {
    setFileError('');
    if (!file) return;

    const extension = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
    const acceptedExtensions = allowedIdCardTypes.get(file.type);
    if (!acceptedExtensions || !acceptedExtensions.includes(extension)) {
      setIdCard(null);
      setFileError('Choose a JPG, PNG, or WEBP image of your college ID card.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > maxIdCardSize) {
      setIdCard(null);
      setFileError('ID card image must be 5 MB or smaller.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setIdCard(file);
  };

  const removeIdCard = () => {
    setIdCard(null);
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!idCard) {
      setFileError('Upload a clear image of your college ID card to continue.');
      return;
    }
    setSubmitting(true);
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    payload.append('name', form.fullName);
    payload.append('role', 'student');
    payload.append('idCard', idCard);

    try {
      await register(payload);
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="safe-area-top safe-area-bottom relative min-h-screen overflow-hidden px-4 py-8 sm:px-6 lg:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="login-aura login-aura-left" />
        <div className="login-aura login-aura-right" />
      </div>
      <main className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-7 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <EngineeringHero />

        <section className="mx-auto w-full max-w-md">
          {submitted ? (
            <div className="glass-panel p-6 sm:p-8">
              <Alert
                type="warning"
                message="Registration submitted with ID card. An administrator will review your request."
              />
              <h2 className="text-xl font-semibold text-slate-900">Pending Admin Approval</h2>
              <p className="mt-2 text-sm text-slate-600">
                You can sign in after your college ID and details have been verified.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700"
              >
                Go to sign in
              </Link>
            </div>
          ) : (
            <div className="glass-panel p-6 sm:p-8">
              <div className="mb-5">
                <p className="glass-chip inline-block text-indigo-700">Student portal</p>
                <h2 className="mt-3 text-2xl font-semibold text-slate-900">
                  Create student account
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Submit your details and college ID for administrator approval.
                </p>
              </div>
              <Alert message={error} onClose={() => setError('')} />
              <Alert type="error" message={fileError} onClose={() => setFileError('')} />

              <form onSubmit={handleSubmit} className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Full name
                  <input
                    className="ios-input mt-1"
                    autoComplete="name"
                    required
                    value={form.fullName}
                    onChange={(event) => update('fullName', event.target.value)}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Roll number
                  <input
                    className="ios-input mt-1"
                    required
                    value={form.rollNumber}
                    onChange={(event) => update('rollNumber', event.target.value)}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Email
                  <input
                    className="ios-input mt-1"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Department
                  <DepartmentSelect
                    className="ios-input mt-1"
                    required
                    value={form.department}
                    onChange={(event) => update('department', event.target.value)}
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Password
                  <input
                    className="ios-input mt-1"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={form.password}
                    onChange={(event) => update('password', event.target.value)}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Class
                    <ClassSelect
                      className="ios-input mt-1"
                      required
                      value={form.class}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        class: event.target.value,
                        semester: '',
                      }))}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Semester
                    <SemesterSelect
                      className="ios-input mt-1"
                      required
                      selectedClass={form.class}
                      value={form.semester}
                      onChange={(event) => update('semester', event.target.value)}
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="student-id-card" className="block text-sm font-medium text-slate-700">
                    Upload College ID Card
                  </label>
                  {idCard ? (
                    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <img
                        src={previewUrl}
                        alt="Selected college ID card preview"
                        className="mx-auto max-h-48 rounded-md object-contain"
                      />
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="truncate text-sm text-slate-600">{idCard.name}</span>
                        <button
                          type="button"
                          onClick={removeIdCard}
                          className="min-h-[40px] rounded-lg px-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="student-id-card"
                      onDragOver={(event) => {
                        event.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        chooseIdCard(event.dataTransfer.files?.[0]);
                      }}
                      className={`mt-2 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition ${
                        dragging
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'border-slate-300 bg-slate-50 hover:border-indigo-600 hover:bg-indigo-50'
                      }`}
                    >
                      <span className="font-semibold text-indigo-700">Drop your ID card here</span>
                      <span className="mt-1 text-sm text-slate-500">
                        or tap to choose JPG, PNG, or WEBP (max 5 MB)
                      </span>
                      <input
                        ref={fileInputRef}
                        id="student-id-card"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        className="sr-only"
                        onChange={(event) => chooseIdCard(event.target.files?.[0])}
                      />
                    </label>
                  )}
                  {idCard && (
                    <input
                      id="student-id-card"
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      onChange={(event) => chooseIdCard(event.target.files?.[0])}
                    />
                  )}
                </div>

                <Button type="submit" disabled={submitting} holdToConfirm className="w-full">
                  {submitting ? 'Submitting registration...' : 'Submit for approval'}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-600">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-indigo-700 underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          )}
          <p className="mt-4 text-center text-xs text-slate-500">
            Government Polytechnic Ambad · Smart Attendance. Seamless Campus.
          </p>
        </section>
      </main>
    </div>
  );
}
