import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import AttendanceSession from '../models/AttendanceSession.js';
import Attendance from '../models/Attendance.js';
import Subject from '../models/Subject.js';
import Teacher from '../models/Teacher.js';
import { isComputerClass } from '../utils/computerClasses.js';
import { isSemesterForClass } from '../utils/academics.js';

const DEFAULT_DURATION_MIN = 15;

async function expireStaleSessions() {
  await AttendanceSession.updateMany(
    { status: 'active', expiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
}

export async function createSession(req, res) {
  try {
    await expireStaleSessions();
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can create sessions' });
    }
    const teacher = await Teacher.findOne({ user: req.user._id });
    if (!teacher) return res.status(404).json({ message: 'Teacher profile not found' });

    const { subjectId, roomNumber: rawRoomNumber, durationMinutes } = req.body;
    const roomNumber = typeof rawRoomNumber === 'string' ? rawRoomNumber.trim() : '';
    if (!subjectId || !roomNumber) {
      return res.status(400).json({ message: 'Subject and room number are required' });
    }
    if (!mongoose.isValidObjectId(subjectId)) {
      return res.status(400).json({ message: 'Select a valid subject' });
    }
    const duration = durationMinutes === undefined || durationMinutes === null || durationMinutes === ''
      ? DEFAULT_DURATION_MIN
      : Number(durationMinutes);
    if (![5, 10, 15, 30, 60].includes(duration)) {
      return res.status(400).json({ message: 'Select a valid session duration' });
    }
    const subject = await Subject.findOne({ _id: subjectId, teacher: teacher._id });
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    if (subject.department !== teacher.department) {
      return res.status(403).json({ message: 'Subject is not assigned in your department' });
    }
    if (!isComputerClass(subject.class) || !isSemesterForClass(subject.class, subject.semester)) {
      return res.status(400).json({ message: 'Subject has an invalid class or semester' });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + duration * 60 * 1000);
    const sessionToken = uuidv4();

    const session = await AttendanceSession.create({
      teacher: teacher._id,
      subject: subject._id,
      department: subject.department,
      class: subject.class,
      semester: subject.semester,
      roomNumber,
      date: now,
      startTime: now,
      expiresAt,
      sessionToken,
      status: 'active',
    });

    const populated = await AttendanceSession.findById(session._id)
      .populate('subject', 'name code class')
      .populate('teacher', 'name employeeId');

    return res.status(201).json({
      session: populated,
      qrPayload: sessionToken,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Failed to create session' });
  }
}

export async function listSessions(req, res) {
  try {
    await expireStaleSessions();
    const filter = {};
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: req.user._id });
      if (!teacher) return res.json([]);
      filter.teacher = teacher._id;
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.class) filter.class = req.query.class;
    if (req.query.subjectId) filter.subject = req.query.subjectId;

    const sessions = await AttendanceSession.find(filter)
      .populate('subject', 'name code')
      .populate('teacher', 'name')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json(sessions);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to list sessions' });
  }
}

export async function getSession(req, res) {
  try {
    await expireStaleSessions();
    const session = await AttendanceSession.findById(req.params.id)
      .populate('subject', 'name code class')
      .populate('teacher', 'name employeeId');
    if (!session) return res.status(404).json({ message: 'Session not found' });
    return res.json(session);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch session' });
  }
}

export async function closeSession(req, res) {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can close sessions' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Session not found' });
    }
    const teacher = await Teacher.findOne({ user: req.user._id });
    const session = await AttendanceSession.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (!teacher || session.teacher.toString() !== teacher._id.toString()) {
      return res.status(403).json({ message: 'Not your session' });
    }
    const totalPresent = await Attendance.countDocuments({ session: session._id });
    session.status = 'closed';
    session.endedAt = new Date();
    session.totalPresent = totalPresent;
    await session.save();
    const populated = await session.populate('subject', 'name code');
    return res.json({
      subject: populated.subject,
      roomNumber: populated.roomNumber,
      totalPresent: populated.totalPresent,
      endedAt: populated.endedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to close session' });
  }
}

export async function getSessionAttendance(req, res) {
  try {
    const sessionId = req.params.sessionId || req.params.id;
    const session = await AttendanceSession.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: req.user._id });
      if (!teacher || session.teacher.toString() !== teacher._id.toString()) {
        return res.status(403).json({ message: 'Not your session' });
      }
    }

    const records = await Attendance.find({ session: session._id })
      .populate({
        path: 'student',
        select: 'name rollNumber class user',
        populate: { path: 'user', select: '_id' },
      })
      .sort({ markedAt: -1 });
    return res.json({ session, records });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch session attendance' });
  }
}
