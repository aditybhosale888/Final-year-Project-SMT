import { Router } from 'express';
import {
  listSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
} from '../controllers/subjectController.js';
import { authenticate, authorize, requireAdminDepartment } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize('admin', 'teacher', 'student'), requireAdminDepartment, listSubjects);
router.get('/:id', authorize('admin', 'teacher', 'student'), requireAdminDepartment, getSubject);
router.post('/', authorize('admin'), requireAdminDepartment, createSubject);
router.put('/:id', authorize('admin'), requireAdminDepartment, updateSubject);
router.delete('/:id', authorize('admin'), requireAdminDepartment, deleteSubject);

export default router;
