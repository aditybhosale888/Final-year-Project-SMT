import { Router } from 'express';
import {
  getTimetable,
  getTimetableFile,
  uploadTimetable,
} from '../controllers/timetableController.js';
import { authenticate, authorize, requireDepartment } from '../middleware/auth.js';
import {
  parseTimetableUpload,
  validateTimetableFile,
} from '../middleware/timetableUpload.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize('admin', 'teacher', 'student'), requireDepartment, getTimetable);
router.get('/file', authorize('admin', 'teacher', 'student'), requireDepartment, getTimetableFile);
router.post(
  '/upload',
  authorize('admin'),
  requireDepartment,
  parseTimetableUpload,
  validateTimetableFile,
  uploadTimetable
);

export default router;
