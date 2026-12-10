import { Router } from 'express';
import { adminLogin } from '../controllers/authController.js';
import {
  getPendingStudentIdCard,
  listPendingStudents,
  updateStudentStatus,
} from '../controllers/adminController.js';
import { authenticate, authorize, requireAdminDepartment } from '../middleware/auth.js';

const router = Router();

router.post('/login', adminLogin);
router.use(authenticate, authorize('admin'), requireAdminDepartment);
router.get('/pending-students', listPendingStudents);
router.get('/students/:id/id-card', getPendingStudentIdCard);
router.patch('/students/:id/status', updateStudentStatus);

export default router;
