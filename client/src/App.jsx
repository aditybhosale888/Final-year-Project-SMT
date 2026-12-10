import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminPendingStudentsPage from './pages/admin/AdminPendingStudentsPage.jsx';
import AdminStudentsPage from './pages/admin/AdminStudentsPage.jsx';
import AdminSubjectsPage from './pages/admin/AdminSubjectsPage.jsx';
import AdminTeachersPage from './pages/admin/AdminTeachersPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import TimetablePage from './pages/TimetablePage.jsx';
import ScanAttendancePage from './pages/student/ScanAttendancePage.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentHistoryPage from './pages/student/StudentHistoryPage.jsx';
import StudentTeachersPage from './pages/student/StudentTeachersPage.jsx';
import StudentProfilePage from './pages/student/StudentProfilePage.jsx';
import TeacherDashboard from './pages/teacher/TeacherDashboard.jsx';
import TeacherReportsPage from './pages/teacher/TeacherReportsPage.jsx';
import TeacherSessionPage from './pages/teacher/TeacherSessionPage.jsx';
import TeacherProfilePage from './pages/teacher/TeacherProfilePage.jsx';

const studentLinks = [
  { to: '/student/dashboard', label: 'Dashboard', end: true },
  { to: '/student/history', label: 'History' },
  { to: '/student/timetable', label: 'Timetable' },
  { to: '/student/teachers', label: 'Teachers' },
  { to: '/student/profile', label: 'My Profile' },
  { to: '/settings', label: 'Settings' },
];

const teacherLinks = [
  { to: '/teacher/dashboard', label: 'Dashboard', end: true },
  { to: '/teacher/session', label: 'Session & QR' },
  { to: '/teacher/reports', label: 'Reports' },
  { to: '/teacher/timetable', label: 'Timetable' },
  { to: '/teacher/profile', label: 'Profile' },
  { to: '/teacher/settings', label: 'Settings' },
];

const adminLinks = [
  { to: '/admin/timetable', label: 'Timetable' },
  { to: '/admin/dashboard', label: 'Dashboard', end: true },
  { to: '/admin/pending-students', label: 'Pending Requests' },
  { to: '/admin/students', label: 'Students' },
  { to: '/admin/teachers', label: 'Teachers' },
  { to: '/admin/subjects', label: 'Subjects & Classes' },
  { to: '/profile', label: 'Profile' },
  { to: '/settings', label: 'Settings' },
];

function ProfileLayout() {
  const { user } = useAuth();
  const layouts = {
    student: { title: 'Student Portal', links: studentLinks },
    teacher: { title: 'Teacher Portal', links: teacherLinks },
    admin: { title: 'Admin Portal', links: adminLinks },
  };
  const layout = layouts[user?.role] || layouts.student;
  return <DashboardLayout title={layout.title} links={layout.links} />;
}

function AccountProfilePage() {
  const { user } = useAuth();
  if (user?.role === 'teacher') return <Navigate to="/teacher/profile" replace />;
  if (user?.role === 'student') return <Navigate to="/student/profile" replace />;
  return <ProfilePage />;
}

function AccountSettingsPage() {
  const { user } = useAuth();
  if (user?.role === 'teacher') return <Navigate to="/teacher/settings" replace />;
  return <SettingsPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route
              path="/student"
              element={<DashboardLayout title="Student Portal" links={studentLinks} />}
            >
              <Route index element={<Navigate to="/student/dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboard />} />
              <Route path="scan" element={<ScanAttendancePage />} />
              <Route path="history" element={<StudentHistoryPage />} />
              <Route path="timetable" element={<TimetablePage />} />
              <Route path="teachers" element={<StudentTeachersPage />} />
              <Route path="profile" element={<StudentProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={['teacher']} />}>
            <Route
              path="/teacher"
              element={<DashboardLayout title="Teacher Portal" links={teacherLinks} />}
            >
              <Route index element={<Navigate to="/teacher/dashboard" replace />} />
              <Route path="dashboard" element={<TeacherDashboard />} />
              <Route path="session" element={<TeacherSessionPage />} />
              <Route path="reports" element={<TeacherReportsPage />} />
              <Route path="timetable" element={<TimetablePage />} />
              <Route path="profile" element={<TeacherProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route
              path="/admin"
              element={<DashboardLayout title="Admin Portal" links={adminLinks} />}
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="overview" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="pending-students" element={<AdminPendingStudentsPage />} />
              <Route path="students" element={<AdminStudentsPage />} />
              <Route path="teachers" element={<AdminTeachersPage />} />
              <Route path="subjects" element={<AdminSubjectsPage />} />
              <Route path="timetable" element={<TimetablePage canUpload />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={['student', 'teacher', 'admin']} />}>
            <Route path="/profile" element={<ProfileLayout />}>
              <Route index element={<AccountProfilePage />} />
            </Route>
            <Route path="/settings" element={<ProfileLayout />}>
              <Route index element={<AccountSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
