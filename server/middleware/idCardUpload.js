import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const middlewareDirectory = path.dirname(fileURLToPath(import.meta.url));
const serverDirectory = path.resolve(middlewareDirectory, '..');
const idCardDirectory = path.resolve(serverDirectory, 'uploads', 'id-cards');

const allowedTypes = {
  'image/jpeg': { extension: '.jpg', extensions: ['.jpg', '.jpeg'] },
  'image/png': { extension: '.png', extensions: ['.png'] },
  'image/webp': { extension: '.webp', extensions: ['.webp'] },
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const type = allowedTypes[file.mimetype];
    const extension = path.extname(file.originalname).toLowerCase();
    if (!type || !type.extensions.includes(extension)) {
      return callback(new Error('ID card must be a JPG, PNG, or WEBP image'));
    }
    return callback(null, true);
  },
});

export function parseIdCardUpload(req, res, next) {
  upload.single('idCard')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'ID card image must be 2 MB or smaller' });
    }
    return res.status(400).json({ message: error.message || 'Invalid ID card upload' });
  });
}

export function validateIdCardUpload(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ message: 'A college ID card image is required' });
  }

  const { buffer, mimetype } = req.file;
  const isValid =
    (mimetype === 'image/jpeg' &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff) ||
    (mimetype === 'image/png' &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
    (mimetype === 'image/webp' &&
      buffer.subarray(0, 4).toString() === 'RIFF' &&
      buffer.subarray(8, 12).toString() === 'WEBP');

  if (!isValid) {
    return res.status(400).json({ message: 'ID card contents do not match a supported image type' });
  }
  return next();
}

export async function saveIdCardFile(file) {
  const extension = allowedTypes[file.mimetype]?.extension;
  if (!extension) throw new Error('Unsupported ID card image type');

  await mkdir(idCardDirectory, { recursive: true });
  const fileName = `${randomUUID()}${extension}`;
  const relativePath = path.posix.join('uploads', 'id-cards', fileName);
  await writeFile(path.join(idCardDirectory, fileName), file.buffer, { flag: 'wx' });
  return relativePath;
}

export function resolveIdCardPath(relativePath) {
  if (typeof relativePath !== 'string' || path.isAbsolute(relativePath)) {
    throw new Error('Invalid stored ID card path');
  }

  const resolvedPath = path.resolve(serverDirectory, relativePath);
  const relativeToIdCards = path.relative(idCardDirectory, resolvedPath);
  if (
    !relativeToIdCards ||
    relativeToIdCards.startsWith('..') ||
    path.isAbsolute(relativeToIdCards)
  ) {
    throw new Error('Invalid stored ID card path');
  }
  return resolvedPath;
}

export async function removeIdCardFile(relativePath) {
  await unlink(resolveIdCardPath(relativePath));
}
