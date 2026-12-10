import { Router } from 'express';
import {
  studentReport,
  classReport,
  subjectReport,
  adminOverview,
} from '../controllers/reportController.js';
import { authenticate, authorize, requireAdminDepartment } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/overview', authorize('admin'), requireAdminDepartment, adminOverview);
router.get('/student/:id', authorize('admin', 'teacher', 'student'), requireAdminDepartment, studentReport);
router.get('/class/:classId', authorize('admin', 'teacher'), requireAdminDepartment, classReport);
router.get('/subject/:subjectId', authorize('admin', 'teacher'), requireAdminDepartment, subjectReport);

export default router;
