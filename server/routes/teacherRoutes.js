import { Router } from 'express';
import {
  listTeachers,
  listStudentTeacherDirectory,
  getTeacher,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  getTeacherProfileById,
  getTeacherProfilePhotoById,
} from '../controllers/teacherController.js';
import { authenticate, authorize, requireAdminDepartment } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/directory', authorize('student', 'admin'), requireAdminDepartment, listStudentTeacherDirectory);
router.get('/', authorize('admin'), requireAdminDepartment, listTeachers);
router.get('/:id/profile', authorize('admin', 'student'), requireAdminDepartment, getTeacherProfileById);
router.get('/:id/profile/photo', authorize('admin', 'student'), requireAdminDepartment, getTeacherProfilePhotoById);
router.get('/:id', authorize('admin', 'teacher', 'student'), requireAdminDepartment, getTeacher);
router.post('/', authorize('admin'), requireAdminDepartment, createTeacher);
router.put('/:id', authorize('admin'), requireAdminDepartment, updateTeacher);
router.delete('/:id', authorize('admin'), requireAdminDepartment, deleteTeacher);

export default router;
