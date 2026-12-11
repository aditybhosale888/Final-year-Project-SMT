import { Router } from 'express';
import {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudentProfile,
  updateStudentProfile,
  getStudentProfilePhoto,
  getStudentProfileById,
  getStudentProfilePhotoById,
  getStudentNotifications,
  markStudentNotificationsRead,
  getStudentLiveLectures,
} from '../controllers/studentController.js';
import { authenticate, authorize, requireAdminDepartment } from '../middleware/auth.js';
import { parseIdCardUpload, validateIdCardUpload } from '../middleware/idCardUpload.js';
import {
  parseProfilePhotoUpload,
  validateProfilePhotoUpload,
} from '../middleware/profilePhotoUpload.js';

const router = Router();

router.use(authenticate);
router.get('/profile', authorize('student'), getStudentProfile);
router.get('/notifications', authorize('student'), getStudentNotifications);
router.patch('/notifications/read', authorize('student'), markStudentNotificationsRead);
router.get('/live-lectures', authorize('student'), getStudentLiveLectures);
router.get('/profile/photo', authorize('student'), getStudentProfilePhoto);
router.put(
  '/profile',
  authorize('student'),
  parseProfilePhotoUpload,
  validateProfilePhotoUpload,
  updateStudentProfile
);
router.get('/', authorize('admin', 'teacher'), requireAdminDepartment, listStudents);
router.get('/:id/profile', authorize('admin', 'teacher'), requireAdminDepartment, getStudentProfileById);
router.get('/:id/profile/photo', authorize('admin', 'teacher'), requireAdminDepartment, getStudentProfilePhotoById);
router.get('/:id', authorize('admin', 'teacher', 'student'), requireAdminDepartment, getStudent);
router.post('/', authorize('admin'), requireAdminDepartment, parseIdCardUpload, validateIdCardUpload, createStudent);
router.put('/:id', authorize('admin'), requireAdminDepartment, updateStudent);
router.delete('/:id', authorize('admin'), requireAdminDepartment, deleteStudent);

export default router;
