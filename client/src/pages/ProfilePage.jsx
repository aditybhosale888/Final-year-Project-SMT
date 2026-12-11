import { useState } from 'react';
import Alert from '../components/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState({
    fullName: user?.fullName || user?.name || '',
    email: user?.email || '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSavingProfile(true);
    try {
      await updateProfile(profile);
      setSuccess('Personal information updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" subtitle="Manage your account information." />
      <Alert message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div className="max-w-2xl">
        <Card>
          <h3 className="text-lg font-semibold text-slate-900">Personal Information</h3>
          <p className="mt-1 text-sm text-slate-500">Update your name and email address.</p>
          <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Full name
              <input
                className="ios-input mt-1"
                autoComplete="name"
                required
                value={profile.fullName}
                onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Email
              <input
                className="ios-input mt-1"
                type="email"
                autoComplete="email"
                required
                value={profile.email}
                onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
              />
            </label>
            {user?.role === 'student' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  Roll number
                  <input className="ios-input mt-1" value={user.rollNumber || ''} disabled />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Class
                  <input className="ios-input mt-1" value={user.class || ''} disabled />
                </label>
                <p className="text-xs text-slate-500 sm:col-span-2">
                  Roll number and class can only be changed by an administrator.
                </p>
              </div>
            )}
            <Button type="submit" disabled={savingProfile} holdToConfirm>
              {savingProfile ? 'Saving...' : 'Save changes'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
