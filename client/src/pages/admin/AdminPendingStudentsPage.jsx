import { useCallback, useEffect, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { adminApi } from '../../services/api.js';
import ProfilePhoto from '../../components/ProfilePhoto.jsx';

export default function AdminPendingStudentsPage() {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [idCardUrl, setIdCardUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingCard, setLoadingCard] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');
  const [cardError, setCardError] = useState('');
  const [message, setMessage] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.pendingStudents();
      setStudents(data);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    if (!selectedStudent) {
      setIdCardUrl('');
      setCardError('');
      setRejecting(false);
      setRejectionReason('');
      return undefined;
    }

    let active = true;
    let objectUrl = '';
    setLoadingCard(true);
    setCardError('');
    adminApi
      .studentIdCard(selectedStudent.id)
      .then(({ data }) => {
        const url = URL.createObjectURL(data);
        if (active) {
          objectUrl = url;
          setIdCardUrl(url);
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch((requestError) => {
        if (active) setCardError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingCard(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedStudent]);

  const updateStatus = async (status) => {
    if (!selectedStudent) return;
    setUpdating(true);
    setError('');
    try {
      const payload = { status };
      if (status === 'rejected' && rejectionReason.trim()) {
        payload.rejectionReason = rejectionReason.trim();
      }
      const { data } = await adminApi.updateStudentStatus(selectedStudent.id, payload);
      setMessage(data.message);
      setSelectedStudent(null);
      await loadStudents();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending student requests"
        subtitle="Review each college ID card before approving student access."
      />
      <Alert type="success" message={message} onClose={() => setMessage('')} />
      <Alert message={error} onClose={() => setError('')} />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm text-slate-700">
          <thead>
            <tr>
              <th className="px-4 py-3">Roll No</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Semester</th>
              <th className="px-4 py-3">Applied Date</th>
              <th className="px-4 py-3">ID Card</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-slate-500">
                  Loading requests...
                </td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-slate-500">
                  There are no pending student requests.
                </td>
              </tr>
            ) : (
              students.map((student) => (
                <tr key={student.id} className="border-t border-slate-200">
                  <td className="px-4 py-3 font-medium">{student.rollNumber}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProfilePhoto
                        user={student}
                        name={student.fullName}
                        className="h-9 w-9 text-xs"
                      />
                      {student.fullName}
                    </div>
                  </td>
                  <td className="px-4 py-3">{student.email}</td>
                  <td className="px-4 py-3">{student.semester || '—'}</td>
                  <td className="px-4 py-3">
                    {student.appliedAt ? new Date(student.appliedAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(student)}
                      className="min-h-[40px] rounded-lg border border-indigo-600 bg-white px-3 py-1.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
                    >
                      View ID
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !updating) setSelectedStudent(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-review-title"
            className="my-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="student-review-title" className="text-xl font-semibold text-slate-900">
                  Verify student ID
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedStudent.fullName} · {selectedStudent.rollNumber}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close ID card review"
                disabled={updating}
                onClick={() => setSelectedStudent(null)}
                className="min-h-[40px] rounded-lg px-3 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <Alert message={cardError} onClose={() => setCardError('')} />
            <div className="mt-4 flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3 sm:min-h-80">
              {loadingCard ? (
                <p className="text-sm text-slate-500">Loading ID card...</p>
              ) : idCardUrl ? (
                <img
                  src={idCardUrl}
                  alt={`${selectedStudent.fullName} college ID card`}
                  className="max-h-[65vh] max-w-full object-contain"
                />
              ) : (
                <p className="text-sm text-slate-500">ID card preview is unavailable.</p>
              )}
            </div>

            {rejecting && (
              <label className="mt-4 block text-sm font-medium text-slate-700">
                Rejection reason (optional)
                <textarea
                  rows="3"
                  maxLength="1000"
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  className="ios-input mt-1 resize-y"
                  placeholder="Explain what needs to be corrected"
                />
              </label>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-3">
              {rejecting ? (
                <>
                  <Button
                    variant="secondary"
                    disabled={updating}
                    onClick={() => setRejecting(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    disabled={updating}
                    holdToConfirm
                    onClick={() => updateStatus('rejected')}
                  >
                    {updating ? 'Rejecting...' : 'Confirm rejection'}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="danger"
                    disabled={updating}
                    onClick={() => setRejecting(true)}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="success"
                    disabled={updating || loadingCard || !idCardUrl}
                    holdToConfirm
                    onClick={() => updateStatus('approved')}
                  >
                    {updating ? 'Approving...' : 'Approve'}
                  </Button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
