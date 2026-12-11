import mongoose from 'mongoose';
import User from '../models/User.js';
import { streamFromGridFS } from '../utils/gridfs.js';

export async function getProfilePhoto(req, res) {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(404).json({ message: 'Profile photo not found' });
  }

  try {
    const user = await User.findById(req.params.userId).select('profilePhotoFileId');
    if (!user?.profilePhotoFileId) {
      return res.status(404).json({ message: 'Profile photo not found' });
    }
    return await streamFromGridFS(user.profilePhotoFileId, res);
  } catch (error) {
    console.error('Failed to load profile photo', error);
    if (!res.headersSent) {
      return res.status(500).json({ message: 'Failed to load profile photo' });
    }
    return undefined;
  }
}
