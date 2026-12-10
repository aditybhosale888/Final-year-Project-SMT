import { mkdirSync, readFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import multer from 'multer';

const middlewareDirectory = path.dirname(fileURLToPath(import.meta.url));
const serverDirectory = path.resolve(middlewareDirectory, '..');
export const profilePhotoDirectory = path.resolve(serverDirectory, 'uploads', 'profile-photos');

mkdirSync(profilePhotoDirectory, { recursive: true });

const allowedTypes = {
  'image/jpeg': { extension: '.jpg', extensions: ['.jpg', '.jpeg'] },
  'image/png': { extension: '.png', extensions: ['.png'] },
  'image/webp': { extension: '.webp', extensions: ['.webp'] },
};

const upload = multer({
  storage: multer.diskStorage({
    destination(_req, _file, callback) {
      callback(null, profilePhotoDirectory);
    },
    filename(_req, file, callback) {
      const type = allowedTypes[file.mimetype];
      callback(null, type ? `${randomUUID()}${type.extension}` : `${randomUUID()}.upload`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const type = allowedTypes[file.mimetype];
    const extension = path.extname(file.originalname).toLowerCase();
    if (!type || !type.extensions.includes(extension)) {
      return callback(new Error('Profile photo must be a JPG, PNG, or WEBP image'));
    }
    return callback(null, true);
  },
});

export function parseProfilePhotoUpload(req, res, next) {
  upload.single('profilePhoto')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Profile photo must be 2 MB or smaller' });
    }
    return res.status(400).json({ message: error.message || 'Invalid profile photo upload' });
  });
}

export function validateProfilePhotoUpload(req, res, next) {
  if (!req.file) return next();

  const buffer = readFileSync(req.file.path);
  const isValid =
    (req.file.mimetype === 'image/jpeg' &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff) ||
    (req.file.mimetype === 'image/png' &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
    (req.file.mimetype === 'image/webp' &&
      buffer.subarray(0, 4).toString() === 'RIFF' &&
      buffer.subarray(8, 12).toString() === 'WEBP');

  if (!isValid) {
    unlinkSync(req.file.path);
    return res.status(400).json({ message: 'Profile photo contents do not match a supported image type' });
  }
  return next();
}

export function resolveProfilePhotoPath(relativePath) {
  if (typeof relativePath !== 'string' || path.isAbsolute(relativePath)) {
    throw new Error('Invalid stored profile photo path');
  }

  const resolvedPath = path.resolve(serverDirectory, relativePath);
  const relativeToPhotos = path.relative(profilePhotoDirectory, resolvedPath);
  if (
    relativeToPhotos.startsWith('..') ||
    path.isAbsolute(relativeToPhotos)
  ) {
    throw new Error('Invalid stored profile photo path');
  }
  return resolvedPath;
}
