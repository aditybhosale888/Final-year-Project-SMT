import mongoose from 'mongoose';
import User from '../models/User.js';
import { resolveIdCardPath } from '../middleware/idCardUpload.js';

export async function listPendingStudents(req, res) {
  try {
    const students = await User.find({
      role: 'student',
      accountStatus: 'pending',
      department: req.user.department,
    })
      .select('fullName name email rollNumber department semester idCardUploadedAt createdAt')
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
      }))
    );
  } catch (error) {
    console.error('Failed to list pending students', error);
    return res.status(500).json({ message: 'Could not load pending student requests' });
  }
}

export async function getPendingStudentIdCard(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Pending student not found' });
  }

  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: 'student',
      department: req.user.department,
    }).select('idCardUrl');
    if (!student?.idCardUrl) {
      return res.status(404).json({ message: 'Student ID card not found' });
    }

    let filePath;
    try {
      filePath = resolveIdCardPath(student.idCardUrl);
    } catch (error) {
      console.error('Invalid stored ID card path', error);
      return res.status(404).json({ message: 'Student ID card not found' });
    }

    return res.sendFile(
      filePath,
      { headers: { 'Cache-Control': 'private, no-store' } },
      (error) => {
        if (!error) return;
        if (error.code === 'ENOENT' && !res.headersSent) {
          res.status(404).json({ message: 'Student ID card not found' });
          return;
        }
        next(error);
      }
    );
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
      department: req.user.department,
    });
    if (!student) return res.status(404).json({ message: 'Student not found' });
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
