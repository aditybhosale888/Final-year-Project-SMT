import User from '../models/User.js';
import Student from '../models/Student.js';
import { removeIdCardFile, saveIdCardFile } from '../middleware/idCardUpload.js';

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
  let idCardUrl;
  let user;
  let student;

  try {
    idCardUrl = await saveIdCardFile(idCardFile);
    user = await User.create({
      fullName,
      email,
      passwordHash: password,
      role: 'student',
      rollNumber,
      department: selectedDepartment,
      class: className,
      semester,
      idCardUrl,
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
    if (idCardUrl) {
      try {
        await removeIdCardFile(idCardUrl);
      } catch (cleanupError) {
        console.error('Failed to remove incomplete ID card upload', cleanupError);
      }
    }
    throw error;
  }
}
