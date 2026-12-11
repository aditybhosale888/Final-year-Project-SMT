import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function roleHome(role) {
  if (role === 'admin') return '/admin/dashboard';
  return role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard';
}

export default function AdminLoginPage() {
  const { user, loading, adminLogin } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <LoadingSpinner fullScreen />;
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await adminLogin(identifier, password);
      navigate(roleHome(loggedIn.role));
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="safe-area-top safe-area-bottom flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <section className="glass-panel w-full max-w-md p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">Admin Sign In</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your pre-provisioned administrator credentials.
          </p>
        </div>
        <Alert message={error} onClose={() => setError('')} />
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Email or Admin ID
            <input
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="Admin email or ID"
              className="ios-input mt-1.5"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              className="ios-input mt-1.5"
            />
          </label>
          <Button type="submit" disabled={submitting} holdToConfirm className="mt-2 w-full">
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
        <Link
          to="/login"
          className="mt-6 inline-flex min-h-11 items-center text-sm font-medium text-slate-600 transition hover:text-indigo-600"
        >
          Back to Login
        </Link>
        <p className="mt-4 text-center text-xs text-slate-500">
          Smart Attendance. Seamless Campus.
        </p>
      </section>
    </main>
  );
}
