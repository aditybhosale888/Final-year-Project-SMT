import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || '/api';
const API_ORIGIN = /^https?:\/\//i.test(apiBaseUrl)
  ? apiBaseUrl.replace(/\/api\/?$/i, '')
  : '';

export function getProfilePhotoUrl(user) {
  const userId = user?._id || user?.id;
  const hasPhoto = Boolean(
    user?.profilePhotoFileId ||
    user?.hasProfilePhoto ||
    user?.profilePhotoUrl ||
    user?.profilePhoto
  );
  if (!userId || !hasPhoto) return null;

  const updatedAt = encodeURIComponent(user.updatedAt || '');
  return `${API_ORIGIN}/api/files/profile-photo/${userId}?t=${updatedAt}`;
}

export function unwrapProfileResponse(data) {
  return data?.profile || data?.student || data?.teacher || data?.user || data;
}

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const storedToken = localStorage.getItem('token')?.trim();
  const token = storedToken && !['null', 'undefined'].includes(storedToken.toLowerCase())
    ? storedToken
    : '';
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const requestUrl = err.config?.url || '';
    const isLoginRequest = /\/(?:auth\/login|admin\/login)(?:$|\?)/.test(requestUrl);
    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    const responseData = err.response?.data;
    const message = responseData?.message || err.message || 'Request failed';
    const apiError = new Error(message);
    apiError.status = status;
    apiError.data = responseData;
    apiError.code = err.code;
    return Promise.reject(apiError);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data, { headers: { 'Content-Type': null } }),
  login: (data) => api.post('/auth/login', data),
  adminLogin: (data) => api.post('/admin/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
  changePassword: (data) => api.patch('/auth/password', data),
};

export const studentsApi = {
  list: (params) => api.get('/students', { params }),
  get: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data, { headers: { 'Content-Type': null } }),
  update: (id, data) => api.put(`/students/${id}`, data),
  deleteStudent: (id) => api.delete(`/students/${id}`),
  getProfile: () => api.get('/student/profile'),
  updateProfile: (formData) => api.put('/student/profile', formData, {
    headers: { 'Content-Type': null },
  }),
};

export const getStudentProfile = () => api.get('/student/profile');
export const updateStudentProfile = (formData) =>
  api.put('/student/profile', formData, { headers: { 'Content-Type': null } });
export const getStudentProfileById = (id) => api.get(`/students/${id}/profile`);
export const getTeacherProfileById = (id) => api.get(`/teachers/${id}/profile`);

export const adminApi = {
  pendingStudents: () => api.get('/admin/pending-students'),
  updateStudentStatus: (id, data) => api.patch(`/admin/students/${id}/status`, data),
  studentIdCard: (id) => api.get(`/admin/students/${id}/id-card`, { responseType: 'blob' }),
};

export const teachersApi = {
  directory: () => api.get('/teachers/directory'),
  assignedSubjects: () => api.get('/teacher/assigned-subjects'),
  list: (params) => api.get('/teachers', { params }),
  getProfile: () => api.get('/teacher/profile'),
  updateProfile: (formData) => api.put('/teacher/profile', formData, {
    headers: { 'Content-Type': null },
  }),
  create: (data) => api.post('/teachers', data),
  update: (id, data) => api.put(`/teachers/${id}`, data),
  deleteTeacher: (id) => api.delete(`/teachers/${id}`),
};

export const subjectsApi = {
  list: (params) => api.get('/subjects', { params }),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  remove: (id) => api.delete(`/subjects/${id}`),
};

export const sessionsApi = {
  create: (data) => api.post('/sessions', data),
  list: (params) => api.get('/sessions', { params }),
  get: (id) => api.get(`/sessions/${id}`),
  close: (id) => api.post(`/sessions/${id}/close`),
  attendance: (id) => api.get(`/sessions/${id}/attendance`),
};

export const attendanceApi = {
  mark: (sessionToken) => api.post('/attendance/mark', { sessionToken }),
  student: (studentId, params) => api.get(`/attendance/student/${studentId}`, { params }),
};

export const studentApi = {
  notifications: () => api.get('/student/notifications'),
  markNotificationsRead: () => api.patch('/student/notifications/read'),
  liveLectures: () => api.get('/student/live-lectures'),
};

export const reportsApi = {
  overview: () => api.get('/reports/overview'),
  student: (id) => api.get(`/reports/student/${id}`),
  class: (classId) => api.get(`/reports/class/${classId}`),
  subject: (subjectId) => api.get(`/reports/subject/${subjectId}`),
};

export const timetableApi = {
  current: () => api.get('/timetable'),
  file: () => api.get('/timetable/file', { responseType: 'blob' }),
  download: () => api.get('/timetable/file', { params: { download: 'true' }, responseType: 'blob' }),
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/timetable/upload', formData, {
      headers: { 'Content-Type': null },
    });
  },
};

export default api;
