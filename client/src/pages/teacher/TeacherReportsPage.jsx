import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import Alert from '../../components/Alert.jsx';
import Card from '../../components/ui/Card.jsx';
import ClassSelect, { COMPUTER_CLASSES } from '../../components/ui/ClassSelect.jsx';
import SemesterSelect from '../../components/ui/SemesterSelect.jsx';
import StudentProfileModal from '../../components/StudentProfileModal.jsx';
import { reportsApi, subjectsApi } from '../../services/api.js';

export default function TeacherReportsPage() {
  const [subjects, setSubjects] = useState([]);
  const [className, setClassName] = useState('');
  const [semester, setSemester] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [classReport, setClassReport] = useState(null);
  const [subjectReport, setSubjectReport] = useState(null);
  const [studentReport, setStudentReport] = useState(null);
  const [activeMode, setActiveMode] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [profileStudentId, setProfileStudentId] = useState('');

  const availableSubjects = className && semester
    ? subjects.filter((subject) => (
      subject.class === className && Number(subject.semester) === Number(semester)
    ))
    : [];
  const matchingStudents = (classReport?.students || []).filter(({ student }) => {
    const query = search.trim().toLowerCase();
    return !query ||
      student.name?.toLowerCase().includes(query) ||
      student.rollNumber?.toLowerCase().includes(query);
  });

  useEffect(() => {
    subjectsApi.list()
      .then((response) => setSubjects(response.data))
      .catch((requestError) => setError(requestError.message));
  }, []);

  const loadClass = async (selectedClass = className) => {
    setError('');
    setStudentReport(null);
    try {
      if (selectedClass) {
        const { data } = await reportsApi.class(selectedClass);
        setClassReport(data);
      } else {
        const results = await Promise.all(COMPUTER_CLASSES.map((year) => reportsApi.class(year)));
        setClassReport({ students: results.flatMap(({ data }) => data.students) });
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const enterMode = async (mode) => {
    setActiveMode((current) => current === mode ? '' : mode);
    setSearch('');
    setStudentReport(null);
    if (!classReport) await loadClass();
  };

  const loadStudentReport = async (student) => {
    setError('');
    try {
      const { data } = await reportsApi.student(student._id);
      setStudentReport(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const viewStudent = (student) => {
    const userId = student?.user?._id || student?.user;
    if (userId) setProfileStudentId(userId);
    else setError('Student account profile is unavailable.');
  };

  const loadSubject = async () => {
    if (!availableSubjects.some((subject) => subject._id === subjectId)) return;
    setError('');
    try {
      const { data } = await reportsApi.subject(subjectId);
      setSubjectReport(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const downloadExcel = () => {
    const rows = classReport?.students || [];
    const data = [
      ['Registered Students Attendance'],
      ['Year', className || 'All Years'],
      [],
      ['Roll Number', 'Name', 'Year', 'Semester', 'Overall Attendance %', 'Present Sessions', 'Total Sessions'],
      ...rows.map(({ student, percentage, present, totalSessions }) => [
        student.rollNumber || '',
        student.name || '',
        student.class || '',
        student.semester || '',
        `${percentage || 0}%`,
        present || 0,
        totalSessions || 0,
      ]),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 18 },
      { wch: 28 },
      { wch: 14 },
      { wch: 12 },
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
    ];
    if (rows.length) worksheet['!autofilter'] = { ref: `A4:G${rows.length + 4}` };
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Registered Students');
    XLSX.writeFile(workbook, 'Registered_Students_Attendance.xlsx');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">Teacher Reports</h2>
        <p className="mt-1 text-sm text-slate-500">Review class attendance and individual student progress.</p>
      </div>
      <Alert message={error} onClose={() => setError('')} />

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            aria-pressed={activeMode === 'all'}
            onClick={() => enterMode('all')}
            className={`min-h-11 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeMode === 'all' ? 'bg-[#4338CA] text-white' : 'bg-[#4F46E5] text-white hover:bg-[#4338CA]'
            }`}
          >
            View All Students
          </button>
          <button
            type="button"
            aria-pressed={activeMode === 'search'}
            onClick={() => enterMode('search')}
            className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
              activeMode === 'search'
                ? 'border-indigo-200 bg-[#EEF2FF] text-[#4338CA]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Search Student
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <ClassSelect
            aria-label="Filter reports by year"
            value={className}
            onChange={(event) => {
              const nextClass = event.target.value;
              setClassName(nextClass);
              setSemester('');
              setSubjectId('');
              setClassReport(null);
              setSubjectReport(null);
              setStudentReport(null);
              if (activeMode) loadClass(nextClass);
            }}
            includeAll
            className="ios-input"
          />
          <SemesterSelect
            aria-label="Filter subjects by semester"
            selectedClass={className}
            value={semester}
            onChange={(event) => {
              setSemester(event.target.value);
              setSubjectId('');
              setSubjectReport(null);
            }}
            className="ios-input"
          />
        </div>
      </Card>

      {activeMode === 'all' ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">Registered Students Attendance</h3>
              <p className="mt-1 text-sm text-slate-500">
                {className || 'All years'} · {classReport?.students.length || 0} students
              </p>
            </div>
            <button
              type="button"
              onClick={downloadExcel}
              disabled={!classReport?.students.length}
              className="min-h-11 rounded-lg bg-[#10B981] px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Download Excel (.xlsx)
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-3">Roll Number</th>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Year</th>
                  <th className="px-3 py-3">Semester</th>
                  <th className="px-3 py-3">Overall Attendance</th>
                  <th className="px-3 py-3">Present / Total</th>
                </tr>
              </thead>
              <tbody>
                {(classReport?.students || []).map(({ student, percentage, present, totalSessions }) => (
                  <tr key={student._id} className="border-t border-slate-200">
                    <td className="whitespace-nowrap px-3 py-3">{student.rollNumber}</td>
                    <td className="px-3 py-3">{student.name}</td>
                    <td className="whitespace-nowrap px-3 py-3">{student.class}</td>
                    <td className="px-3 py-3">{student.semester || '—'}</td>
                    <td className="px-3 py-3">{percentage || 0}%</td>
                    <td className="whitespace-nowrap px-3 py-3">{present || 0} / {totalSessions || 0}</td>
                  </tr>
                ))}
                {classReport && classReport.students.length === 0 ? (
                  <tr><td colSpan="6" className="px-3 py-6 text-center text-slate-500">No registered students found.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {activeMode === 'search' ? (
        <Card>
          <h3 className="font-semibold text-slate-900">Search Student</h3>
          <input
            type="search"
            aria-label="Search by student name or roll number"
            placeholder="Search by name or roll number"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="ios-input mt-3"
          />
          <div className="mt-4 space-y-3">
            {matchingStudents.map(({ student, percentage, present, totalSessions }) => (
              <div key={student._id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">{student.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {student.rollNumber} · {student.class} · {percentage || 0}% attendance · {present || 0}/{totalSessions || 0} sessions
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => loadStudentReport(student)}
                    className="min-h-10 rounded-lg bg-[#4F46E5] px-3 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]"
                  >
                    Attendance Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => viewStudent(student)}
                    className="min-h-10 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-[#EEF2FF]"
                  >
                    View Profile
                  </button>
                </div>
              </div>
            ))}
            {classReport && matchingStudents.length === 0 ? (
              <p className="py-5 text-center text-sm text-slate-500">No students match this search.</p>
            ) : null}
          </div>
          {studentReport ? (
            <section className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="font-semibold text-slate-900">
                {studentReport.student?.name} — Overall Attendance
              </h4>
              <p className="mt-2 text-sm text-slate-700">
                {studentReport.stats?.percentage || 0}% · {studentReport.stats?.presentCount || 0} / {studentReport.stats?.totalSessions || 0} sessions
              </p>
              <h5 className="mt-5 text-sm font-semibold text-slate-900">Subject-wise Breakdown</h5>
              <div className="mt-2 space-y-2">
                {(studentReport.bySubject || []).map((row) => (
                  <div key={row.subject?._id || row.subject?.code} className="flex flex-wrap justify-between gap-2 border-t border-slate-200 py-2 text-sm">
                    <span className="text-slate-700">{row.subject?.code} · {row.subject?.name}</span>
                    <span className="font-medium text-slate-900">
                      {row.percentage}% · {row.present}/{row.totalSessions}
                    </span>
                  </div>
                ))}
                {!studentReport.bySubject?.length ? (
                  <p className="text-sm text-slate-500">No subject attendance has been recorded.</p>
                ) : null}
              </div>
            </section>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <h3 className="font-semibold text-slate-900">Subject Report</h3>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <select
            aria-label="Select subject for report"
            disabled={!className || !semester || availableSubjects.length === 0}
            value={subjectId}
            onChange={(event) => {
              setSubjectId(event.target.value);
              setSubjectReport(null);
            }}
            className="ios-input"
          >
            <option value="">
              {!className || !semester
                ? 'Select year and semester first'
                : availableSubjects.length ? 'Select subject' : 'No subjects for this semester'}
            </option>
            {availableSubjects.map((subject) => (
              <option key={subject._id} value={subject._id}>{subject.code} — {subject.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadSubject}
            disabled={!subjectId}
            className="min-h-11 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50 sm:w-auto"
          >
            Load Report
          </button>
        </div>
        {subjectReport ? (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-3">Roll Number</th>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Attendance</th>
                  <th className="px-3 py-3">Present / Total</th>
                  <th className="px-3 py-3">Profile</th>
                </tr>
              </thead>
              <tbody>
                {subjectReport.students.map(({ student, percentage, present, totalSessions }) => (
                  <tr key={student._id} className="border-t border-slate-200">
                    <td className="px-3 py-3">{student.rollNumber}</td>
                    <td className="px-3 py-3">{student.name}</td>
                    <td className="px-3 py-3">{percentage || 0}%</td>
                    <td className="px-3 py-3">{present || 0} / {totalSessions || 0}</td>
                    <td className="px-3 py-3">
                      <button type="button" onClick={() => viewStudent(student)} className="font-semibold text-indigo-700 hover:underline">
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>

      {profileStudentId ? (
        <StudentProfileModal studentId={profileStudentId} onClose={() => setProfileStudentId('')} />
      ) : null}
    </div>
  );
}
