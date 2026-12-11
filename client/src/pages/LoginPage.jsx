import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert.jsx';
import EngineeringHero from '../components/EngineeringHero.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function roleHome(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'teacher') return '/teacher/dashboard';
  return '/student/dashboard';
}

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [accountNotice, setAccountNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <LoadingSpinner fullScreen />;
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setAccountNotice(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(identifier, password, role);
      navigate(roleHome(loggedIn.role));
    } catch (err) {
      if (err.status === 403 && err.data?.accountStatus === 'pending') {
        setAccountNotice({ type: 'warning', message: err.message });
      } else if (err.status === 403 && err.data?.accountStatus === 'rejected') {
        setAccountNotice({ type: 'error', message: err.message });
      } else {
        setError(err.message);
      }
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
      <Link
        to="/admin-login"
        aria-label="Admin sign in"
        title="Admin sign in"
        className="absolute right-4 top-4 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 sm:right-6 sm:top-6"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3 19 6v5c0 4.8-3 8-7 10-4-2-7-5.2-7-10V6l7-3Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
        </svg>
      </Link>
      <main className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-7 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <EngineeringHero />

        <section className="mx-auto w-full max-w-md">
          <div className="glass-panel p-6 sm:p-8">
            <div className="mb-5">
              <h2 className="text-2xl font-semibold text-slate-900">Sign in</h2>
              <p className="mt-1 text-sm text-slate-600">
                Sign in to your {role} account.
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Choose sign-in role"
              className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
            >
              {['student', 'teacher'].map((option) => (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={role === option}
                  onClick={() => {
                    setRole(option);
                    setAccountNotice(null);
                    setError('');
                  }}
                  className={`min-h-11 rounded-lg px-3 text-sm font-semibold capitalize transition ${
                    role === option
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            {accountNotice && (
              <Alert
                type={accountNotice.type}
                message={accountNotice.message}
                onClose={() => setAccountNotice(null)}
              />
            )}
            <Alert message={error} onClose={() => setError('')} />
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-sm text-slate-700">
                {role === 'student' ? 'Email or Roll No' : 'Email or Teacher ID'}
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={role === 'student' ? 'Email or roll number' : 'Email or teacher ID'}
                  className="ios-input mt-1.5"
                />
              </label>
              <label className="block text-sm text-slate-700">
                Password
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className="ios-input mt-1.5"
                />
              </label>
              <Button type="submit" disabled={submitting} holdToConfirm className="mt-2 w-full">
                {submitting ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
            {role === 'student' && (
              <p className="mt-6 text-center text-sm text-slate-600">
                New student?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-indigo-600 underline-offset-4 hover:underline"
                >
                  Create account / Register
                </Link>
              </p>
            )}
          </div>
          <p className="mt-4 text-center text-xs text-slate-500">
            Government Polytechnic Ambad · Smart Attendance. Seamless Campus.
          </p>
        </section>
      </main>
    </div>
  );
}
