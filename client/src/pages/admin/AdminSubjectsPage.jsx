import { useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import AddEntityModal from '../../components/admin/AddEntityModal.jsx';
import AdminSearchToolbar from '../../components/admin/AdminSearchToolbar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import ClassSelect from '../../components/ui/ClassSelect.jsx';
import DepartmentSelect from '../../components/ui/DepartmentSelect.jsx';
import SemesterSelect from '../../components/ui/SemesterSelect.jsx';
import { subjectsApi, teachersApi } from '../../services/api.js';
import { MSBTE_CO_SUBJECTS, SESSION_TYPES } from '../../constants/academics.js';

const emptyForm = {
  code: '',
  name: '',
  class: '',
  semester: '',
  department: 'Computer Engineering',
  sessionType: 'Theory',
  teacherId: '',
};

function defaultSessionType(subjectType = '') {
  if (subjectType.includes('Theory')) return 'Theory';
  if (subjectType.includes('Practical')) return 'Practical';
  if (subjectType.includes('Seminar') || subjectType.includes('Project') || subjectType === 'Activity') {
    return 'Seminar / Project';
  }
  return 'Theory';
}

export default function AdminSubjectsPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState({ ...emptyForm, department: user?.department || emptyForm.department });
  const [editingSubject, setEditingSubject] = useState(null);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const [subjectResponse, teacherResponse] = await Promise.all([
        subjectsApi.list(),
        teachersApi.list(),
      ]);
      setSubjects(subjectResponse.data);
      setTeachers(teacherResponse.data);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    const payload = {
      ...form,
      semester: Number(form.semester),
      teacherId: form.teacherId || undefined,
    };

    try {
      if (editingSubject) {
        await subjectsApi.update(editingSubject._id, payload);
      } else {
        await subjectsApi.create(payload);
      }
      setForm({ ...emptyForm, department: user?.department || emptyForm.department });
      setEditingSubject(null);
      setAddOpen(false);
      setMessage(`Subject ${editingSubject ? 'updated' : 'added'} successfully.`);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    if (submitting) return;
    setAddOpen(false);
    setForm({ ...emptyForm, department: user?.department || emptyForm.department });
    setEditingSubject(null);
    setError('');
  };

  const openAddModal = () => {
    setError('');
    setMessage('');
    setEditingSubject(null);
    setForm({ ...emptyForm, department: user?.department || emptyForm.department });
    setAddOpen(true);
  };

  const openEditModal = (subject) => {
    const catalogSubject = (MSBTE_CO_SUBJECTS[subject.class] || [])
      .find((entry) => entry.code === subject.code);
    setError('');
    setMessage('');
    setEditingSubject(subject);
    setForm({
      code: subject.code,
      name: catalogSubject?.name || subject.name,
      class: subject.class,
      semester: subject.semester || catalogSubject?.semester || '',
      department: user?.department || subject.department || 'Computer Engineering',
      sessionType: subject.sessionType || defaultSessionType(catalogSubject?.type),
      teacherId: subject.teacher?._id || subject.teacher || '',
    });
    setAddOpen(true);
  };

  const catalogSubjects = form.class && form.semester
    ? (MSBTE_CO_SUBJECTS[form.class] || [])
      .filter((subject) => subject.semester === Number(form.semester))
    : [];
  const hasCatalogSelection = catalogSubjects.some((subject) => subject.code === form.code);
  const visibleSubjects = subjects.filter((subject) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query ||
      subject.name?.toLowerCase().includes(query) ||
      subject.code?.toLowerCase().includes(query) ||
      subject.teacher?.name?.toLowerCase().includes(query) ||
      subject.teacher?.employeeId?.toLowerCase().includes(query);
    return matchesSearch && (!filterClass || subject.class === filterClass);
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Manage subjects & classes</h2>
        <p className="mt-1 text-sm text-slate-500">Create subjects and assign them to classes and teachers.</p>
      </div>
      <Alert type="success" message={message} onClose={() => setMessage('')} />
      <Alert message={error} onClose={() => setError('')} />
      <AdminSearchToolbar
        search={search}
        onSearchChange={setSearch}
        searchLabel="Search subjects by name, code, or assigned teacher"
        placeholder="Search subject, code, or teacher"
        filterClass={filterClass}
        onClassChange={setFilterClass}
        onAdd={openAddModal}
        addLabel="Add Subject"
      />

      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm sm:block">
        <table className="min-w-full text-sm text-slate-700">
          <thead>
            <tr>
              <th className="px-4 py-3 text-left">Code</th>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Class</th>
              <th className="px-4 py-3 text-left">Semester</th>
              <th className="px-4 py-3 text-left">Session Type</th>
              <th className="px-4 py-3 text-left">Teacher</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleSubjects.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-slate-500">
                  No subjects found.
                </td>
              </tr>
            ) : visibleSubjects.map((subject) => (
              <tr key={subject._id} className="border-t border-slate-200 transition-colors hover:bg-slate-50">
                <td className="px-4 py-3">{subject.code}</td>
                <td className="px-4 py-3">{subject.name}</td>
                <td className="px-4 py-3">{subject.class}</td>
                <td className="px-4 py-3">{subject.semester || '—'}</td>
                <td className="px-4 py-3">{subject.sessionType || 'Theory'}</td>
                <td className="px-4 py-3">{subject.teacher?.name || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => openEditModal(subject)}
                    className="min-h-10 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 sm:hidden">
        {visibleSubjects.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500 shadow-sm">
            No subjects found.
          </div>
        ) : visibleSubjects.map((subject) => (
          <article key={subject._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-semibold text-slate-900">{subject.name}</h3>
            <p className="mt-1 text-sm text-slate-600">
              {subject.code} · {subject.class} · Sem {subject.semester || '—'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {subject.sessionType || 'Theory'} · {subject.teacher?.name || 'No teacher assigned'}
            </p>
            <button
              type="button"
              onClick={() => openEditModal(subject)}
              className="mt-3 min-h-11 w-full rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              Edit Subject
            </button>
          </article>
        ))}
      </div>

      {addOpen ? (
        <AddEntityModal
          title={editingSubject ? 'Edit Subject' : 'Add Subject'}
          submitLabel={editingSubject ? 'Save Changes' : 'Add Subject'}
          loadingLabel={editingSubject ? 'Saving...' : 'Adding...'}
          loading={submitting}
          error={error}
          onClose={closeModal}
          onSubmit={handleSubmit}
        >
          <label className="block text-sm font-medium text-slate-700">
            Select Department
            <DepartmentSelect
              value={form.department}
              disabled
              onChange={(event) => setForm((current) => ({
                ...current,
                department: event.target.value,
                class: '',
                semester: '',
                code: '',
                name: '',
              }))}
              className="ios-input mt-1"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Select Year
            <ClassSelect
              required
              value={form.class}
              onChange={(event) => setForm((current) => ({
                ...current,
                class: event.target.value,
                semester: '',
                code: '',
                name: '',
                sessionType: 'Theory',
              }))}
              className="ios-input mt-1"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Select Semester
            <SemesterSelect
              required
              selectedClass={form.class}
              value={form.semester}
              onChange={(event) => setForm((current) => ({
                ...current,
                semester: event.target.value,
                code: '',
                name: '',
                sessionType: 'Theory',
              }))}
              className="ios-input mt-1"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Select Subject
            <select
              required
              disabled={!form.class || !form.semester || catalogSubjects.length === 0}
              value={form.code}
              onChange={(event) => {
                const subject = catalogSubjects.find((entry) => entry.code === event.target.value);
                const legacySubject = !subject &&
                  editingSubject?.class === form.class &&
                  Number(editingSubject.semester) === Number(form.semester) &&
                  editingSubject.code === event.target.value
                  ? editingSubject
                  : null;
                setForm((current) => ({
                  ...current,
                  code: subject?.code || legacySubject?.code || '',
                  name: subject?.name || legacySubject?.name || '',
                  semester: subject?.semester || legacySubject?.semester || '',
                  sessionType: subject
                    ? defaultSessionType(subject.type)
                    : legacySubject
                      ? current.sessionType
                      : 'Theory',
                }));
              }}
              className="ios-input mt-1"
            >
              <option value="">
                {!form.class || !form.semester
                  ? 'Select class and semester first'
                  : catalogSubjects.length
                    ? 'Select a subject'
                    : 'No subjects for this semester'}
              </option>
              {editingSubject &&
                editingSubject.class === form.class &&
                Number(editingSubject.semester) === Number(form.semester) &&
                form.code &&
                !hasCatalogSelection ? (
                <option value={form.code}>{form.code} - {form.name}</option>
              ) : null}
              {catalogSubjects.map((subject) => (
                <option key={subject.code} value={subject.code}>
                  {subject.code} - {subject.name} ({subject.type})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Subject Code
            <input className="ios-input mt-1" value={form.code} readOnly />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Session Type
            <select
              required
              value={form.sessionType}
              onChange={(event) => setForm((current) => ({ ...current, sessionType: event.target.value }))}
              className="ios-input mt-1"
            >
              {SESSION_TYPES.map((sessionType) => (
                <option key={sessionType} value={sessionType}>{sessionType}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Assign Teacher
            <select
              value={form.teacherId}
              onChange={(event) => setForm((current) => ({ ...current, teacherId: event.target.value }))}
              className="ios-input mt-1"
            >
              <option value="">No teacher assigned</option>
              {teachers.map((teacher) => (
                <option key={teacher._id} value={teacher._id}>
                  {teacher.name} {teacher.employeeId ? `(${teacher.employeeId})` : ''}
                </option>
              ))}
            </select>
          </label>
        </AddEntityModal>
      ) : null}
    </div>
  );
}
