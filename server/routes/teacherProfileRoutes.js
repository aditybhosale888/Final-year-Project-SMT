import { Router } from 'express';
import {
  getTeacherSelfProfile,
  listAssignedSubjects,
  getTeacherSelfProfilePhoto,
  updateTeacherSelfProfile,
} from '../controllers/teacherController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  parseProfilePhotoUpload,
  validateProfilePhotoUpload,
} from '../middleware/profilePhotoUpload.js';

const router = Router();

router.use(authenticate, authorize('teacher'));
router.get('/profile', getTeacherSelfProfile);
router.get('/assigned-subjects', listAssignedSubjects);
router.get('/profile/photo', getTeacherSelfProfilePhoto);
router.put(
  '/profile',
  parseProfilePhotoUpload,
  validateProfilePhotoUpload,
  updateTeacherSelfProfile
);

export default router;
