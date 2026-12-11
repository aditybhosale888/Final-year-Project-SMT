import { useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { teachersApi } from '../../services/api.js';
import TeacherProfileModal from '../../components/TeacherProfileModal.jsx';
import ProfilePhoto from '../../components/ProfilePhoto.jsx';

export default function StudentTeachersPage() {
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  useEffect(() => {
    teachersApi
      .directory()
      .then(({ data }) => setTeachers(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers"
        subtitle="Browse teacher profiles and assigned subjects."
      />
      <Alert message={error} />
      {loading ? (
        <LoadingSpinner />
      ) : teachers.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600">No teachers are available yet.</p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {teachers.map((teacher) => (
            <article
              key={teacher._id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <ProfilePhoto
                    user={teacher}
                    name={teacher.fullName}
                    className="h-11 w-11 text-sm"
                  />
                  <h3 className="break-words text-lg font-semibold text-slate-900">{teacher.fullName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTeacherId(teacher._id)}
                  className="min-h-11 w-full rounded-lg bg-[#4F46E5] px-3 py-2 text-sm font-semibold text-white hover:bg-[#4338CA] sm:w-auto"
                >
                  View Profile
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {selectedTeacherId ? (
        <TeacherProfileModal
          teacherId={selectedTeacherId}
          onClose={() => setSelectedTeacherId('')}
        />
      ) : null}
    </div>
  );
}
