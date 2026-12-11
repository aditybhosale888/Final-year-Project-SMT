import mongoose from 'mongoose';
import User from '../models/User.js';
import { streamFromGridFS } from '../utils/gridfs.js';
import { sameDepartment } from '../utils/profileResponse.js';

export async function listPendingStudents(req, res) {
  try {
    const students = await User.find({
      role: 'student',
      accountStatus: 'pending',
      department: req.user.department,
    })
      .select('fullName name email rollNumber department semester idCardUploadedAt createdAt updatedAt profilePhotoFileId')
      .sort({ createdAt: 1 })
      .lean();

    return res.json(
      students.map((student) => ({
        id: student._id,
        fullName: student.fullName || student.name,
        rollNumber: student.rollNumber,
        email: student.email,
        department: student.department,
        semester: student.semester,
        appliedAt: student.idCardUploadedAt || student.createdAt,
        idCardUrl: `/api/admin/students/${student._id}/id-card`,
        hasProfilePhoto: Boolean(student.profilePhotoFileId),
        profilePhotoUrl: student.profilePhotoFileId
          ? `/api/files/profile-photo/${student._id}`
          : null,
        profilePhoto: student.profilePhotoFileId
          ? `/api/files/profile-photo/${student._id}`
          : null,
        updatedAt: student.updatedAt,
      }))
    );
  } catch (error) {
    console.error('Failed to list pending students', error);
    return res.status(500).json({ message: 'Could not load pending student requests' });
  }
}

export async function getStudentIdCard(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Student not found' });
  }

  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: 'student',
    }).select('+idCardFileId');
    if (!student || !sameDepartment(student.department, req.user.department)) {
      return res.status(404).json({ message: 'Student not found' });
    }
    if (!student.idCardFileId) {
      return res.status(404).json({ message: 'Student ID card not found' });
    }
    return await streamFromGridFS(student.idCardFileId, res);
  } catch (error) {
    console.error('Failed to load pending student ID card', error);
    return res.status(500).json({ message: 'Could not load student ID card' });
  }
}

export async function updateStudentStatus(req, res) {
  const { status } = req.body;
  const rejectionReason = String(req.body.rejectionReason || '').trim();
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be approved or rejected' });
  }
  if (rejectionReason.length > 1000) {
    return res.status(400).json({ message: 'Rejection reason must be 1000 characters or fewer' });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Pending student not found' });
  }

  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: 'student',
    });
    if (!student) return res.status(404).json({ message: 'Student not found' });
    if (!sameDepartment(student.department, req.user.department)) {
      return res.status(404).json({ message: 'Student not found' });
    }
    if (student.accountStatus !== 'pending') {
      return res.status(409).json({ message: 'This student request has already been reviewed' });
    }

    student.accountStatus = status;
    student.approvedBy = req.user._id;
    student.approvedAt = new Date();
    student.rejectionReason = status === 'rejected' ? rejectionReason : '';
    await student.save();

    return res.json({
      message: status === 'approved' ? 'Student approved' : 'Student registration rejected',
      student: {
        id: student._id,
        fullName: student.fullName,
        email: student.email,
        department: student.department,
        accountStatus: student.accountStatus,
      },
    });
  } catch (error) {
    console.error('Failed to update student approval status', error);
    return res.status(500).json({ message: 'Could not update student approval status' });
  }
}
