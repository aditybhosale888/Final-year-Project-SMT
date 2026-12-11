import { useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import ClassSelect from '../../components/ui/ClassSelect.jsx';
import { studentsApi } from '../../services/api.js';
import StudentProfileModal from '../../components/StudentProfileModal.jsx';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal.jsx';
import AddEntityModal from '../../components/admin/AddEntityModal.jsx';
import AdminSearchToolbar from '../../components/admin/AdminSearchToolbar.jsx';
import DepartmentSelect from '../../components/ui/DepartmentSelect.jsx';
import SemesterSelect from '../../components/ui/SemesterSelect.jsx';
import ProfilePhoto from '../../components/ProfilePhoto.jsx';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  department: 'Computer Engineering',
  rollNumber: '',
  class: '',
  semester: '',
};

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [idCard, setIdCard] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filterClass, setFilterClass] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [removingId, setRemovingId] = useState('');
  const [profileStudentId, setProfileStudentId] = useState('');
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!idCard) {
      setIdCardPreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(idCard);
    setIdCardPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [idCard]);

  const load = async () => {
    try {
      const params = filterClass ? { class: filterClass } : {};
      const { data } = await studentsApi.list(params);
      setStudents(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [filterClass]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!editingStudent && !idCard) {
      setError('Upload a JPG, PNG, or WEBP college ID card (maximum 5 MB).');
      return;
    }

    setSubmitting(true);
    try {
      if (editingStudent) {
        await studentsApi.update(editingStudent._id, {
          name: form.name,
          email: form.email,
          rollNumber: form.rollNumber,
          department: form.department,
          class: form.class,
          semester: Number(form.semester),
        });
      } else {
        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => payload.append(key, value));
        payload.append('idCard', idCard);
        await studentsApi.create(payload);
      }
      setForm(emptyForm);
      setEditingStudent(null);
      setIdCard(null);
      setAddOpen(false);
      setMessage(`Student ${editingStudent ? 'updated' : 'added'} successfully.`);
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
    setEditingStudent(null);
    setIdCard(null);
    setError('');
  };

  const openAddModal = () => {
    setForm(emptyForm);
    setEditingStudent(null);
    setIdCard(null);
    setError('');
    setMessage('');
    setAddOpen(true);
  };

  const openEditModal = (student) => {
    setForm({
      ...emptyForm,
      name: student.name || '',
      email: student.email || student.user?.email || '',
      department: student.department || 'Computer Engineering',
      rollNumber: student.rollNumber || '',
      class: student.class || '',
      semester: student.semester || '',
    });
    setEditingStudent(student);
    setIdCard(null);
    setError('');
    setMessage('');
    setAddOpen(true);
  };

  const handleDelete = async () => {
    const student = studentToDelete;
    if (!student) return;
    const userId = student.user?._id || student.user;
    if (!userId) {
      setError('Cannot find this student account. Refresh the list and try again.');
      return;
    }

    setError('');
    setMessage('');
    setRemovingId(student._id);
    try {
      const { data } = await studentsApi.deleteStudent(userId);
      setStudents((current) => current.filter((entry) => entry._id !== student._id));
      setMessage(data.message);
      setStudentToDelete(null);
      setProfileStudentId('');
    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingId('');
    }
  };

  const visibleStudents = students.filter((student) => {
    const query = search.trim().toLowerCase();
    return !query ||
      student.name?.toLowerCase().includes(query) ||
      student.rollNumber?.toLowerCase().includes(query);
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Manage students</h2>
        <p className="mt-1 text-sm text-slate-600">Add students and review class rosters.</p>
      </div>
      <Alert type="success" message={message} onClose={() => setMessage('')} />
      <Alert message={error} onClose={() => setError('')} />

      <AdminSearchToolbar
        search={search}
        onSearchChange={setSearch}
        searchLabel="Search students by name or roll number"
        placeholder="Search name or roll number"
        filterClass={filterClass}
        onClassChange={setFilterClass}
        onAdd={openAddModal}
        addLabel="Add Student"
      />

      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
        <table className="min-w-full text-sm text-slate-700">
          <thead>
            <tr>
              <th className="px-4 py-3 text-left">Roll Number</th>
              <th className="px-4 py-3 text-left">Student Name</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleStudents.length === 0 ? (
              <tr>
                <td colSpan="3" className="px-4 py-8 text-center text-slate-500">
                  No students found.
                </td>
              </tr>
            ) : (
              visibleStudents.map((s) => (
                <tr key={s._id} className="border-t border-slate-200">
                  <td className="px-4 py-3">{s.rollNumber}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <div className="flex items-center gap-3">
                      <ProfilePhoto
                        user={s.user}
                        name={s.name}
                        className="h-9 w-9 text-xs"
                      />
                      {s.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEditModal(s)}
                      className="mr-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const userId = s.user?._id || s.user;
                        if (userId) setProfileStudentId(userId);
                        else setError('Cannot find this student account. Refresh the list and try again.');
                      }}
                      className="mr-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1.5 font-medium text-indigo-600 hover:bg-indigo-100"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                        <circle cx="12" cy="12" r="2.5" />
                      </svg>
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentToDelete(s)}
                      disabled={removingId === s._id}
                      aria-label={`Delete profile for student ${s.name}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-100 px-3 py-1.5 font-medium text-red-800 hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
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
        {visibleStudents.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500 shadow-sm">
            No students found.
          </div>
        ) : visibleStudents.map((student) => (
          <article key={student._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex min-w-0 items-center gap-3">
              <ProfilePhoto
                user={student.user}
                name={student.name}
                className="h-10 w-10 text-xs"
              />
              <div className="min-w-0">
                <h3 className="break-words font-semibold text-slate-900">{student.name}</h3>
                <p className="mt-1 break-all text-sm text-slate-600">{student.rollNumber}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => openEditModal(student)}
                className="min-h-11 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  const userId = student.user?._id || student.user;
                  if (userId) setProfileStudentId(userId);
                  else setError('Cannot find this student account. Refresh the list and try again.');
                }}
                className="min-h-11 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-100"
              >
                View Profile
              </button>
              <button
                type="button"
                onClick={() => setStudentToDelete(student)}
                disabled={removingId === student._id}
                className="min-h-11 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-800 hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                Delete Profile
              </button>
            </div>
          </article>
        ))}
      </div>
      {addOpen ? (
        <AddEntityModal
          title={editingStudent ? 'Edit Student' : 'Add Student'}
          submitLabel={editingStudent ? 'Save Changes' : 'Add Student'}
          loadingLabel={editingStudent ? 'Saving...' : 'Adding...'}
          loading={submitting}
          error={error}
          onClose={closeAddModal}
          onSubmit={handleSubmit}
        >
          <label className="block text-sm font-medium text-slate-700">
            Full Name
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
          {!editingStudent ? (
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
          ) : null}
          <label className="block text-sm font-medium text-slate-700">
            Roll Number
            <input
              className="ios-input mt-1"
              required
              value={form.rollNumber}
              onChange={(event) => setForm((current) => ({ ...current, rollNumber: event.target.value }))}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
              Department
              <DepartmentSelect
                value={form.department}
                onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
                className="ios-input mt-1"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Class
              <ClassSelect
                id="student-class"
                required
                value={form.class}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  class: event.target.value,
                  semester: '',
                }))}
                className="ios-input mt-1"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Semester
              <SemesterSelect
                className="ios-input mt-1"
                required
                selectedClass={form.class}
                value={form.semester}
                onChange={(event) => setForm((current) => ({ ...current, semester: event.target.value }))}
              />
            </label>
          </div>
          {!editingStudent ? (
            <label className="block text-sm font-medium text-slate-700">
              College ID Card
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                required
                onChange={(event) => {
                  const file = event.target.files?.[0] || null;
                  const extension = file?.name.split('.').pop()?.toLowerCase();
                  const supportedFile =
                    file &&
                    [
                      ['image/jpeg', 'jpg'],
                      ['image/jpeg', 'jpeg'],
                      ['image/png', 'png'],
                      ['image/webp', 'webp'],
                    ].some(([type, ext]) => file.type === type && extension === ext);
                  if (file && (!supportedFile || file.size === 0 || file.size > 5 * 1024 * 1024)) {
                    setIdCard(null);
                    setError('Choose a JPG, PNG, or WEBP college ID card no larger than 5 MB.');
                    event.target.value = '';
                    return;
                  }
                  setIdCard(file);
                  setError('');
                }}
                className="ios-input mt-1 h-auto cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-700"
                aria-label="Upload student college ID card"
              />
            </label>
          ) : null}
          {!editingStudent && idCardPreview ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-medium text-slate-600">{idCard?.name}</p>
              <img
                src={idCardPreview}
                alt="College ID card preview"
                className="max-h-48 w-full rounded-md object-contain"
              />
            </div>
          ) : null}
        </AddEntityModal>
      ) : null}
      {profileStudentId ? (
        <StudentProfileModal
          studentId={profileStudentId}
          onClose={() => setProfileStudentId('')}
        />
      ) : null}
      {studentToDelete ? (
        <ConfirmDeleteModal
          title="Delete student profile?"
          message={`Permanently remove ${studentToDelete.name} (${studentToDelete.rollNumber})? Their attendance history and college ID image will also be deleted. This cannot be undone.`}
          loading={removingId === studentToDelete._id}
          onClose={() => setStudentToDelete(null)}
          onConfirm={handleDelete}
        />
      ) : null}
    </div>
  );
}
