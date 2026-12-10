import { Router } from 'express';
import {
  register,
  login,
  me,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { parseIdCardUpload, validateIdCardUpload } from '../middleware/idCardUpload.js';

const router = Router();

function allowStudentRegistration(req, res, next) {
  if (req.body?.role !== undefined && req.body.role !== 'student') {
    return res.status(403).json({ message: 'Only students can self-register' });
  }
  return next();
}

router.post('/register', parseIdCardUpload, allowStudentRegistration, validateIdCardUpload, register);
router.post('/login', login);
router.get('/me', authenticate, me);
router.patch('/profile', authenticate, updateProfile);
router.patch('/password', authenticate, changePassword);

export default router;
