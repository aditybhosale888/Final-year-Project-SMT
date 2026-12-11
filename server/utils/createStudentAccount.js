import User from '../models/User.js';
import Student from '../models/Student.js';
import { deleteFromGridFS, uploadToGridFS } from './gridfs.js';
import { randomUUID } from 'node:crypto';

const imageExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export async function createStudentAccount({
  fullName,
  email,
  password,
  rollNumber,
  department,
  class: className,
  semester,
  idCardFile,
  accountStatus = 'pending',
  approvedBy = null,
}) {
  const selectedDepartment = department || 'Computer Engineering';
  let idCardFileId;
  let user;
  let student;

  try {
    const extension = imageExtensions[idCardFile.mimetype];
    if (!extension) throw new Error('Unsupported ID card image type');
    const idCardUpload = await uploadToGridFS(
      idCardFile.buffer,
      `${randomUUID()}${extension}`,
      idCardFile.mimetype,
      { purpose: 'id-card' }
    );
    idCardFileId = idCardUpload.fileId;
    user = await User.create({
      fullName,
      email,
      passwordHash: password,
      role: 'student',
      rollNumber,
      department: selectedDepartment,
      class: className,
      semester,
      idCardFileId,
      idCardContentType: idCardUpload.contentType,
      idCardUploadedAt: new Date(),
      accountStatus,
      approvedBy,
      approvedAt: accountStatus === 'approved' ? new Date() : null,
    });

    student = await Student.create({
      user: user._id,
      rollNumber,
      name: fullName,
      email,
      department: selectedDepartment,
      class: className,
      semester,
    });

    user.studentId = student._id;
    await user.save();
    return { user, student };
  } catch (error) {
    if (student) {
      try {
        await Student.deleteOne({ _id: student._id });
      } catch (cleanupError) {
        console.error('Failed to remove incomplete student profile', cleanupError);
      }
    }
    if (user) {
      try {
        await User.deleteOne({ _id: user._id });
      } catch (cleanupError) {
        console.error('Failed to remove incomplete student account', cleanupError);
      }
    }
    if (idCardFileId) await deleteFromGridFS(idCardFileId);
    throw error;
  }
}
