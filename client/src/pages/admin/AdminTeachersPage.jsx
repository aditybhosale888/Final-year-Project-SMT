import { useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import { teachersApi } from '../../services/api.js';
import TeacherProfileModal from '../../components/TeacherProfileModal.jsx';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal.jsx';
import AddEntityModal from '../../components/admin/AddEntityModal.jsx';
import AdminSearchToolbar from '../../components/admin/AdminSearchToolbar.jsx';
import DepartmentSelect from '../../components/ui/DepartmentSelect.jsx';
import ProfilePhoto from '../../components/ProfilePhoto.jsx';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  employeeId: '',
  department: 'Computer Engineering',
};

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [removingId, setRemovingId] = useState('');
  const [profileTeacherId, setProfileTeacherId] = useState('');
  const [teacherToDelete, setTeacherToDelete] = useState(null);

  const load = async () => {
    try {
      const { data } = await teachersApi.list();
      setTeachers(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await teachersApi.create(form);
      setForm(emptyForm);
      setAddOpen(false);
      setMessage('Teacher added successfully.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const closeAddModal = () => {
    if (submitting) return;
    setAddOpen(false);
    setForm(emptyForm);
    setError('');
  };

  const handleDelete = async () => {
    const teacher = teacherToDelete;
    if (!teacher) return;
    const userId = teacher.user?._id || teacher.user;
    if (!userId) {
      setError('Cannot find this teacher account. Refresh the list and try again.');
      return;
    }

    setError('');
    setMessage('');
    setRemovingId(teacher._id);
    try {
      const { data } = await teachersApi.deleteTeacher(userId);
      setTeachers((current) => current.filter((entry) => entry._id !== teacher._id));
      setMessage(data.message);
      setTeacherToDelete(null);
      setProfileTeacherId('');
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingId('');
    }
  };

  const visibleTeachers = teachers.filter((teacher) => {
    const query = search.trim().toLowerCase();
    return !query ||
      teacher.name?.toLowerCase().includes(query) ||
      teacher.employeeId?.toLowerCase().includes(query);
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white sm:text-3xl">Manage teachers</h2>
        <p className="mt-1 text-sm text-slate-400">Add teachers and review staff details.</p>
      </div>
      <Alert type="success" message={message} onClose={() => setMessage('')} />
      <Alert message={error} onClose={() => setError('')} />
      <AdminSearchToolbar
        search={search}
        onSearchChange={setSearch}
        searchLabel="Search teachers by name or teacher ID"
        placeholder="Search teacher name or ID"
        onAdd={() => {
          setError('');
          setMessage('');
          setAddOpen(true);
        }}
        addLabel="Add Teacher"
      />
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
        <table className="min-w-full text-sm text-slate-200">
          <thead className="bg-slate-700/70 text-slate-300">
            <tr>
              <th className="px-4 py-3 text-left">Teacher Name</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleTeachers.length === 0 ? (
              <tr>
                <td colSpan="2" className="px-4 py-8 text-center text-slate-400">
                  No teachers added yet.
                </td>
              </tr>
            ) : (
              visibleTeachers.map((t) => (
                <tr key={t._id} className="border-t border-slate-700 transition-colors hover:bg-slate-700/40">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <div className="flex items-center gap-3">
                      <ProfilePhoto
                        user={t.user}
                        name={t.name}
                        className="h-9 w-9 text-xs"
                      />
                      {t.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        const userId = t.user?._id || t.user;
                        if (userId) setProfileTeacherId(userId);
                        else setError('Cannot find this teacher account. Refresh the list and try again.');
                      }}
                      className="mr-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#4F46E5] px-3 py-1.5 font-medium text-white hover:bg-[#4338CA]"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                        <circle cx="12" cy="12" r="2.5" />
                      </svg>
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeacherToDelete(t)}
                      disabled={removingId === t._id}
                      aria-label={`Delete profile for teacher ${t.name}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#EF4444] px-3 py-1.5 font-medium text-white hover:bg-[#DC2626] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                      </svg>
                      Delete Profile
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 sm:hidden">
        {visibleTeachers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500 shadow-sm">
            No teachers added yet.
          </div>
        ) : visibleTeachers.map((teacher) => (
          <article key={teacher._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex min-w-0 items-center gap-3">
              <ProfilePhoto
                user={teacher.user}
                name={teacher.name}
                className="h-10 w-10 text-xs"
              />
              <h3 className="break-words font-semibold text-slate-900">{teacher.name}</h3>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const userId = teacher.user?._id || teacher.user;
                  if (userId) setProfileTeacherId(userId);
                  else setError('Cannot find this teacher account. Refresh the list and try again.');
                }}
                className="min-h-11 rounded-lg bg-[#4F46E5] px-3 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]"
              >
                View Profile
              </button>
              <button
                type="button"
                onClick={() => setTeacherToDelete(teacher)}
                disabled={removingId === teacher._id}
                className="min-h-11 rounded-lg bg-[#EF4444] px-3 py-2 text-sm font-semibold text-white hover:bg-[#DC2626] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Delete Profile
              </button>
            </div>
          </article>
        ))}
      </div>
      {addOpen ? (
        <AddEntityModal
          title="Add Teacher"
          submitLabel="Add Teacher"
          loading={submitting}
          error={error}
          onClose={closeAddModal}
          onSubmit={handleCreate}
        >
          <label className="block text-sm font-medium text-slate-700">
            Teacher Name
            <input
              className="ios-input mt-1"
              autoComplete="name"
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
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
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Teacher ID
            <input
              className="ios-input mt-1"
              required
              value={form.employeeId}
              onChange={(event) => setForm((current) => ({ ...current, employeeId: event.target.value }))}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Department
            <DepartmentSelect
              className="ios-input mt-1"
              value={form.department}
              onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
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
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            />
          </label>
        </AddEntityModal>
      ) : null}
      {profileTeacherId ? (
        <TeacherProfileModal
          teacherId={profileTeacherId}
          onClose={() => setProfileTeacherId('')}
        />
      ) : null}
      {teacherToDelete ? (
        <ConfirmDeleteModal
          title="Delete teacher profile?"
          message={`Permanently remove ${teacherToDelete.name} (${teacherToDelete.employeeId})? Their subjects will be unassigned and active sessions closed. Attendance history will remain. This cannot be undone.`}
          loading={removingId === teacherToDelete._id}
          onClose={() => setTeacherToDelete(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
