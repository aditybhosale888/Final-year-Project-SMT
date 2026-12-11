import { useState } from 'react';
import Alert from '../components/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function SettingsPage() {
  const { changePassword } = useAuth();
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (password.newPassword !== password.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      await changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSuccess('Password changed successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your account security." />
      {error ? <Alert message={error} onClose={() => setError('')} /> : null}
      {success ? <Alert type="success" message={success} onClose={() => setSuccess('')} /> : null}

      <Card className="max-w-2xl">
        <h2 className="text-lg font-semibold text-slate-900">Change Password</h2>
        <p className="mt-1 text-sm text-slate-500">
          Confirm your current password before choosing a new one.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Current password
            <input
              className="ios-input mt-1"
              type="password"
              autoComplete="current-password"
              required
              value={password.currentPassword}
              onChange={(event) => setPassword((current) => ({
                ...current,
                currentPassword: event.target.value,
              }))}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input
              className="ios-input mt-1"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={password.newPassword}
              onChange={(event) => setPassword((current) => ({
                ...current,
                newPassword: event.target.value,
              }))}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Confirm new password
            <input
              className="ios-input mt-1"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={password.confirmPassword}
              onChange={(event) => setPassword((current) => ({
                ...current,
                confirmPassword: event.target.value,
              }))}
            />
          </label>
          <Button type="submit" disabled={saving} holdToConfirm>
            {saving ? 'Changing...' : 'Change password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
