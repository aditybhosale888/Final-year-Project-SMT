import mongoose from 'mongoose';
import { Readable } from 'node:stream';

let bucket;
let bucketDatabase;

function getBucket() {
  const database = mongoose.connection.db;
  if (!database) {
    throw new Error('MongoDB must be connected before accessing GridFS');
  }
  if (!bucket || bucketDatabase !== database) {
    bucket = new mongoose.mongo.GridFSBucket(database, { bucketName: 'uploads' });
    bucketDatabase = database;
  }
  return bucket;
}

export function uploadToGridFS(buffer, filename, contentType, metadata = {}) {
  const uploadStream = getBucket().openUploadStream(filename, { contentType, metadata });
  return new Promise((resolve, reject) => {
    uploadStream.once('error', reject);
    uploadStream.once('finish', () => resolve({
      fileId: uploadStream.id,
      contentType,
    }));
    Readable.from([buffer]).pipe(uploadStream);
  });
}

export async function streamFromGridFS(fileId, res) {
  if (!mongoose.Types.ObjectId.isValid(fileId)) {
    return res.status(404).json({ message: 'File not found' });
  }

  const objectId = new mongoose.Types.ObjectId(fileId);
  const files = await getBucket().find({ _id: objectId }).toArray();
  const file = files[0];
  if (!file) return res.status(404).json({ message: 'File not found' });

  res.set('Content-Type', file.contentType || 'application/octet-stream');
  res.set('Cache-Control', 'private, max-age=3600');
  const downloadStream = getBucket().openDownloadStream(objectId);
  downloadStream.once('error', (error) => {
    console.error('GridFS download failed', error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to load file' });
    } else {
      res.destroy(error);
    }
  });
  downloadStream.pipe(res);
  return undefined;
}

export async function deleteFromGridFS(fileId) {
  if (!fileId) return;
  try {
    await getBucket().delete(new mongoose.Types.ObjectId(fileId));
  } catch (error) {
    console.error('Failed to delete GridFS file', error);
  }
}
