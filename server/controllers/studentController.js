import mongoose from 'mongoose';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import Subject from '../models/Subject.js';
import { createStudentAccount } from '../utils/createStudentAccount.js';
import { COMPUTER_CLASSES, isComputerClass } from '../utils/computerClasses.js';
import { removeIdCardFile } from '../middleware/idCardUpload.js';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import AttendanceSession from '../models/AttendanceSession.js';
import Notification from '../models/Notification.js';
import {
  resolveProfilePhotoPath,
} from '../middleware/profilePhotoUpload.js';
import { DEPARTMENTS, isSemesterForClass } from '../utils/academics.js';

export async function getStudentNotifications(req, res) {
  try {
    const filter = { recipient: req.user._id };
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('subject', 'name code')
        .sort({ createdAt: -1 })
        .lean(),
      Notification.countDocuments({ ...filter, isRead: false }),
    ]);
    return res.json({ notifications, unreadCount });
  } catch (error) {
    console.error('Failed to fetch student notifications', error);
    return res.status(500).json({ message: 'Failed to fetch notifications' });
  }
}

export async function markStudentNotificationsRead(req, res) {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return res.json({ modifiedCount: result.modifiedCount });
  } catch (error) {
    console.error('Failed to mark student notifications as read', error);
    return res.status(500).json({ message: 'Failed to mark notifications as read' });
  }
}

export async function getStudentLiveLectures(req, res) {
  try {
    const student = await Student.findOne({ user: req.user._id }).select('_id department class');
    if (!student) return res.status(404).json({ message: 'Student profile not found' });
    const department = DEPARTMENTS.includes(student.department?.trim())
      ? student.department.trim()
      : DEPARTMENTS.includes(req.user.department?.trim())
        ? req.user.department.trim()
        : 'Computer Engineering';
    const className = isComputerClass(student.class?.trim())
      ? student.class.trim()
      : isComputerClass(req.user.class?.trim())
        ? req.user.class.trim()
        : '3rd Year';

    await User.updateOne(
      {
        _id: req.user._id,
        role: 'student',
        $or: [
          { department: { $nin: DEPARTMENTS } },
          { class: { $nin: COMPUTER_CLASSES } },
        ],
      },
      { $set: { department, class: className } }
    );
    const studentUpdates = {};
    if (!DEPARTMENTS.includes(student.department?.trim())) studentUpdates.department = department;
    if (!isComputerClass(student.class?.trim())) studentUpdates.class = className;
    if (Object.keys(studentUpdates).length) {
      await Student.updateOne({ _id: student._id }, { $set: studentUpdates });
    }

    const sessions = await AttendanceSession.find({
      status: 'active',
      expiresAt: { $gt: new Date() },
      department,
      class: className,
    })
      .populate('subject', 'name code semester')
      .populate({
        path: 'teacher',
        select: 'name user',
        populate: { path: 'user', select: 'fullName' },
      })
      .sort({ startTime: -1 })
      .lean();
    const sessionIds = sessions.map((session) => session._id);
    const markedSessionIds = sessionIds.length
      ? await Attendance.distinct('session', { student: student._id, session: { $in: sessionIds } })
      : [];
    const markedSet = new Set(markedSessionIds.map(String));
    const lectures = sessions.map((session) => ({
      ...session,
      teacher: session.teacher
        ? {
            _id: session.teacher._id,
            fullName: session.teacher.user?.fullName || session.teacher.name || '',
          }
        : null,
      alreadyMarked: markedSet.has(String(session._id)),
    }));
    return res.json(lectures);
  } catch (error) {
    console.error('Failed to fetch live lectures', error);
    return res.status(500).json({ message: 'Failed to fetch live lectures' });
  }
}

function studentProfileResponse(user, student) {
  return {
    id: user._id,
    fullName: user.fullName || student?.name || user.name || '',
    email: user.email,
    role: user.role,
    rollNumber: user.rollNumber || student?.rollNumber || '',
    department: user.department || student?.department || '',
    class: user.class || student?.class || '',
    semester: user.semester || student?.semester,
    accountStatus: user.accountStatus,
    profilePhoto: user.profilePhoto ? '/api/student/profile/photo' : null,
    mobileNumber: user.mobileNumber || '',
    parentMobileNumber: user.parentMobileNumber || '',
    villageName: user.villageName || '',
    address: user.address || '',
    dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : null,
    gender: user.gender || '',
    bloodGroup: user.bloodGroup || '',
  };
}

export async function getStudentProfile(req, res) {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash -password -name');
    if (!user || user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can access this profile' });
    }
    const student = await Student.findOne({ user: user._id });
    return res.json({ profile: studentProfileResponse(user, student) });
  } catch (err) {
    console.error('Failed to fetch student profile', err);
    return res.status(500).json({ message: 'Failed to fetch student profile' });
  }
}

export async function getStudentProfilePhoto(req, res) {
  try {
    const user = await User.findById(req.user._id).select('role profilePhoto');
    if (!user || user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can access this photo' });
    }
    if (!user.profilePhoto) return res.status(404).json({ message: 'Profile photo not found' });
    const photoPath = resolveProfilePhotoPath(user.profilePhoto);
    return res.sendFile(photoPath);
  } catch (err) {
    if (err.code === 'ENOENT') return res.status(404).json({ message: 'Profile photo not found' });
    console.error('Failed to load profile photo', err);
    return res.status(500).json({ message: 'Failed to load profile photo' });
  }
}

export async function getStudentProfileById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Student not found' });
  }

  try {
    const user = await User.findOne({ _id: req.params.id, role: 'student' })
      .select('-passwordHash -password -name')
      .lean();
    if (!user || (req.user.role === 'admin' && user.department !== req.user.department)) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const student = await Student.findOne({ user: user._id }).lean();
    const studentId = student?._id || user.studentId;
    let attendance = null;
    if (studentId) {
      const className = user.class || student?.class;
      const sessionFilter = { status: { $in: ['active', 'closed', 'expired'] } };
      const attendanceFilter = {
        student: studentId,
        status: { $in: ['present', 'late'] },
      };
      if (req.user.role === 'admin') {
        const subjectIds = await Subject.find({ department: req.user.department }).distinct('_id');
        sessionFilter.subject = { $in: subjectIds };
        attendanceFilter.subject = { $in: subjectIds };
      }
      if (className) {
        sessionFilter.class = className;
        attendanceFilter.class = className;
      }
      const [attendedSessions, totalSessions] = await Promise.all([
        Attendance.countDocuments(attendanceFilter),
        AttendanceSession.countDocuments(sessionFilter),
      ]);
      attendance = {
        overallPercentage: totalSessions
          ? Math.round((attendedSessions / totalSessions) * 100)
          : 0,
        totalSessions,
        attendedSessions,
      };
    }

    return res.json({
      profile: {
        id: user._id,
        fullName: user.fullName || student?.name || '',
        email: user.email,
        rollNumber: user.rollNumber || student?.rollNumber || '',
        class: user.class || student?.class || '',
        semester: user.semester || student?.semester || null,
        accountStatus: user.accountStatus || 'approved',
        profilePhoto: user.profilePhoto ? `/api/students/${user._id}/profile/photo` : null,
        mobileNumber: user.mobileNumber || '',
        parentMobileNumber: user.parentMobileNumber || '',
        villageName: user.villageName || '',
        address: user.address || '',
        dateOfBirth: user.dateOfBirth || null,
        gender: user.gender || '',
        bloodGroup: user.bloodGroup || '',
        createdAt: user.createdAt,
        attendance,
      },
    });
  } catch (error) {
    console.error('Failed to fetch student profile by ID', error);
    return res.status(500).json({ message: 'Failed to fetch student profile' });
  }
}

export async function getStudentProfilePhotoById(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Profile photo not found' });
  }

  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: 'student',
      ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
    }).select('profilePhoto');
    if (!user?.profilePhoto) return res.status(404).json({ message: 'Profile photo not found' });
    const photoPath = resolveProfilePhotoPath(user.profilePhoto);
    return res.sendFile(
      photoPath,
      { headers: { 'Cache-Control': 'private, no-store' } },
      (error) => {
        if (!error) return;
        if (error.code === 'ENOENT' && !res.headersSent) {
          res.status(404).json({ message: 'Profile photo not found' });
          return;
        }
        next(error);
      }
    );
  } catch (error) {
    console.error('Failed to load student profile photo', error);
    return res.status(500).json({ message: 'Failed to load profile photo' });
  }
}

export async function updateStudentProfile(req, res) {
  try {
    const user = await User.findById(req.user._id);
    if (!user || user.role !== 'student') {
      if (req.file) await unlink(req.file.path).catch(() => {});
      return res.status(403).json({ message: 'Only students can update this profile' });
    }

    const body = req.body || {};
    if (Object.hasOwn(body, 'department')) {
      const department = String(body.department || '').trim();
      if (!DEPARTMENTS.includes(department)) {
        if (req.file) await unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: 'Select a valid department' });
      }
      user.department = department;
    }
    if (Object.hasOwn(body, 'mobileNumber')) {
      const mobileNumber = String(body.mobileNumber || '').trim();
      if (mobileNumber && !/^\d{10}$/.test(mobileNumber)) {
        if (req.file) await unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: 'Mobile number must be exactly 10 digits' });
      }
      user.mobileNumber = mobileNumber;
    }
    if (Object.hasOwn(body, 'parentMobileNumber')) {
      const parentMobileNumber = String(body.parentMobileNumber || '').trim();
      if (parentMobileNumber && !/^\d{10}$/.test(parentMobileNumber)) {
        if (req.file) await unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: 'Parent / guardian mobile number must be exactly 10 digits' });
      }
      user.parentMobileNumber = parentMobileNumber;
    }
    if (Object.hasOwn(body, 'villageName')) user.villageName = String(body.villageName).trim();
    if (Object.hasOwn(body, 'address')) user.address = String(body.address).trim();
    if (Object.hasOwn(body, 'dateOfBirth')) {
      const dateValue = String(body.dateOfBirth || '').trim();
      if (!dateValue) {
        user.dateOfBirth = null;
      } else {
        const dateOfBirth = new Date(`${dateValue}T00:00:00.000Z`);
        if (!Number.isFinite(dateOfBirth.getTime()) || dateOfBirth.toISOString().slice(0, 10) !== dateValue) {
          if (req.file) await unlink(req.file.path).catch(() => {});
          return res.status(400).json({ message: 'Enter a valid date of birth' });
        }
        user.dateOfBirth = dateOfBirth;
      }
    }
    if (Object.hasOwn(body, 'gender')) {
      const gender = String(body.gender);
      if (!['Male', 'Female', 'Other', ''].includes(gender)) {
        if (req.file) await unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: 'Select a valid gender' });
      }
      user.gender = gender;
    }
    if (Object.hasOwn(body, 'bloodGroup')) {
      const bloodGroup = String(body.bloodGroup);
      if (!['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''].includes(bloodGroup)) {
        if (req.file) await unlink(req.file.path).catch(() => {});
        return res.status(400).json({ message: 'Select a valid blood group' });
      }
      user.bloodGroup = bloodGroup;
    }

    const oldProfilePhoto = user.profilePhoto;
    if (req.file) {
      const fileName = path.basename(req.file.path);
      user.profilePhoto = path.posix.join('uploads', 'profile-photos', fileName);
    }

    try {
      await user.save();
    } catch (err) {
      if (req.file) await unlink(req.file.path).catch(() => {});
      throw err;
    }

    if (req.file && oldProfilePhoto) {
      try {
        await unlink(resolveProfilePhotoPath(oldProfilePhoto));
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.error('Failed to remove old profile photo', error);
        }
      }
    }

    const student = await Student.findOne({ user: user._id });
    if (student && Object.hasOwn(body, 'department')) {
      student.department = user.department;
      await student.save();
    }
    return res.json({ profile: studentProfileResponse(user, student) });
  } catch (err) {
    console.error('Failed to update student profile', err);
    return res.status(500).json({ message: 'Failed to update student profile' });
  }
}

export async function listStudents(req, res) {
  try {
    const { class: className, department, search } = req.query;
    const filter = {};
    if (className) filter.class = className;
    if (req.user.role === 'admin') {
      filter.department = req.user.department;
    } else if (department) {
      filter.department = department;
    }
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { rollNumber: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }
    const students = await Student.find(filter)
      .populate('user', 'email role accountStatus semester')
      .sort({ name: 1 });
    return res.json(students);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch students' });
  }
}

export async function getStudent(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const student = await Student.findOne(filter).populate('user', 'email role');
    if (!student) return res.status(404).json({ message: 'Student not found' });
    return res.json(student);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch student' });
  }
}

export async function createStudent(req, res) {
  const fullName = String(req.body.fullName || req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const rollNumber = String(req.body.rollNumber || '').trim();
  const department = req.user.department;
  const className = String(req.body.class || '').trim();
  const semester = Number(req.body.semester);

  if (!fullName || !email || !password || !rollNumber || !department || !className) {
    return res.status(400).json({ message: 'Missing required fields' });
  }
  if (!isComputerClass(className)) {
    return res.status(400).json({ message: 'Select a valid Computer Department year' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  if (!isSemesterForClass(className, semester)) {
    return res.status(400).json({ message: 'Select a semester for the selected class' });
  }
  if (!req.file) return res.status(400).json({ message: 'A college ID card image is required' });
  if (!DEPARTMENTS.includes(department)) {
    return res.status(400).json({ message: 'Admin account must have a valid department' });
  }

  try {
    const [existingEmail, existingUserRoll, existingStudentRoll] = await Promise.all([
      User.exists({ email }),
      User.exists({ rollNumber }),
      Student.exists({ rollNumber }),
    ]);
    if (existingEmail) return res.status(409).json({ message: 'Email already exists' });
    if (existingUserRoll || existingStudentRoll) {
      return res.status(409).json({ message: 'Roll number exists' });
    }

    const { student } = await createStudentAccount({
      fullName,
      email,
      password,
      rollNumber,
      department,
      class: className,
      semester: Number.isInteger(semester) ? semester : undefined,
      idCardFile: req.file,
      accountStatus: 'approved',
      approvedBy: req.user._id,
    });
    return res.status(201).json(student);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email or roll number already exists' });
    }
    console.error('Failed to create student', err);
    return res.status(500).json({ message: 'Failed to create student' });
  }
}

export async function updateStudent(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const student = await Student.findOne(filter);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const { name, rollNumber, department, class: className, email, semester } = req.body;
    if (req.user.role === 'admin' && department !== undefined && department !== req.user.department) {
      return res.status(403).json({ message: 'You can only manage students in your department' });
    }
    if (className !== undefined && !isComputerClass(className)) {
      return res.status(400).json({ message: 'Select a valid Computer Department year' });
    }
    const updatedClass = className === undefined ? student.class : className;
    const updatedSemester = semester === undefined ? student.semester : Number(semester);
    if (
      (className !== undefined || semester !== undefined) &&
      !isSemesterForClass(updatedClass, updatedSemester)
    ) {
      return res.status(400).json({ message: 'Select a semester for the selected class' });
    }
    if (department !== undefined && !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ message: 'Select a valid department' });
    }
    const user = await User.findById(student.user);
    if (req.user.role === 'admin' && (!user || user.department !== req.user.department)) {
      return res.status(404).json({ message: 'Student not found' });
    }
    if (name) student.name = name;
    if (rollNumber) student.rollNumber = rollNumber;
    if (department !== undefined) student.department = department;
    if (className) student.class = className;
    if (email) student.email = email;
    if (semester !== undefined) student.semester = Number(semester);
    await student.save();

    if (user) {
      if (name) user.fullName = name;
      if (rollNumber) user.rollNumber = rollNumber;
      if (email) user.email = email.toLowerCase();
      if (department !== undefined) user.department = department;
      if (className) user.class = className;
      if (semester !== undefined) user.semester = Number(semester);
      await user.save();
    }
    return res.json(student);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update student' });
  }
}

export async function deleteStudent(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: 'Student not found' });
  }

  try {
    const user = await User.findOne({
      _id: id,
      ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
    });
    if (!user) return res.status(404).json({ message: 'Student not found' });
    if (user.role !== 'student') {
      return res.status(403).json({ message: 'This account is not a student' });
    }

    const studentRecords = await Student.find({ user: user._id });
    if (
      req.user.role === 'admin' &&
      studentRecords.some((student) => student.department !== req.user.department)
    ) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (user.idCardUrl) {
      try {
        await removeIdCardFile(user.idCardUrl);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }

    const studentIds = studentRecords.map((student) => student._id);
    if (user.studentId && !studentIds.some((studentId) => studentId.equals(user.studentId))) {
      studentIds.push(user.studentId);
    }
    if (studentIds.length) {
      const attendanceFilter = { student: { $in: studentIds } };
      if (req.user.role === 'admin') {
        attendanceFilter.subject = {
          $in: await Subject.find({ department: req.user.department }).distinct('_id'),
        };
      }
      await Attendance.deleteMany(attendanceFilter);
    }

    await Student.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    return res.json({ message: 'Student account removed successfully' });
  } catch (err) {
    console.error('Failed to remove student account', err);
    return res.status(500).json({ message: 'Failed to remove student account' });
  }
}
