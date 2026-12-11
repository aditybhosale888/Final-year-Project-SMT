import { Router } from 'express';
import { getProfilePhoto } from '../controllers/fileController.js';

const router = Router();

router.get('/profile-photo/:userId', getProfilePhoto);

export default router;
