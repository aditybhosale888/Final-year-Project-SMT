import mongoose from 'mongoose';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Attendance from '../models/Attendance.js';
import AttendanceSession from '../models/AttendanceSession.js';
import Subject from '../models/Subject.js';
import {
  computeStudentAttendanceStats,
  subjectWiseStats,
} from '../utils/attendanceStats.js';

export async function studentReport(req, res) {
  try {
    const { id } = req.params;
    if (req.user.role === 'student') {
      const self = await Student.findOne({ user: req.user._id });
      if (!self || self._id.toString() !== id) {
        return res.status(403).json({ message: 'Cannot view other student reports' });
      }
    }
    const studentFilter = { _id: id };
    if (req.user.role === 'admin') studentFilter.department = req.user.department;
    const student = await Student.findOne(studentFilter);
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const subjectIds = req.user.role === 'admin'
      ? await Subject.find({ department: req.user.department }).distinct('_id')
      : undefined;
    const stats = await computeStudentAttendanceStats(id, { subjectIds });
    const bySubject = await subjectWiseStats(id, { subjectIds });
    const historyFilter = { student: id };
    if (subjectIds) historyFilter.subject = { $in: subjectIds };
    const history = await Attendance.find(historyFilter)
      .populate('subject', 'name code')
      .sort({ date: -1 })
      .limit(100);

    return res.json({ student, stats, bySubject, history });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate student report' });
  }
}

export async function classReport(req, res) {
  try {
    const { classId } = req.params;
    const studentFilter = { class: classId };
    if (req.user.role === 'admin') studentFilter.department = req.user.department;
    const students = await Student.find(studentFilter).populate('user', '_id');
    const studentIds = students.map((s) => s._id);

    const subjectIds = req.user.role === 'admin'
      ? await Subject.find({ department: req.user.department }).distinct('_id')
      : undefined;
    const sessionFilter = { class: classId };
    if (subjectIds) sessionFilter.subject = { $in: subjectIds };
    const sessions = await AttendanceSession.find(sessionFilter);
    const totalSessions = sessions.length;

    const report = [];
    for (const st of students) {
      const attendanceFilter = {
        student: st._id,
        class: classId,
        status: 'present',
      };
      if (subjectIds) attendanceFilter.subject = { $in: subjectIds };
      const present = await Attendance.countDocuments(attendanceFilter);
      const percentage = totalSessions > 0 ? Math.round((present / totalSessions) * 100) : 0;
      report.push({
        student: st,
        present,
        totalSessions,
        percentage,
        belowThreshold: percentage < 75 && totalSessions > 0,
      });
    }

    return res.json({
      class: classId,
      totalSessions,
      students: report,
      below75: report.filter((r) => r.belowThreshold),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate class report' });
  }
}

export async function subjectReport(req, res) {
  try {
    const { subjectId } = req.params;
    const subjectFilter = { _id: subjectId };
    if (req.user.role === 'admin') subjectFilter.department = req.user.department;
    const subject = await Subject.findOne(subjectFilter);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const totalSessions = await AttendanceSession.countDocuments({ subject: subjectId });
    const studentFilter = { class: subject.class };
    if (req.user.role === 'admin') studentFilter.department = req.user.department;
    const students = await Student.find(studentFilter).populate('user', '_id');

    const rows = [];
    for (const st of students) {
      const present = await Attendance.countDocuments({
        student: st._id,
        subject: subjectId,
        status: 'present',
      });
      const percentage = totalSessions > 0 ? Math.round((present / totalSessions) * 100) : 0;
      rows.push({ student: st, present, totalSessions, percentage });
    }

    const daily = await Attendance.aggregate([
      { $match: { subject: new mongoose.Types.ObjectId(subjectId) } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.json({ subject, totalSessions, students: rows, dailyTrend: daily });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate subject report' });
  }
}

function dayBounds(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export async function adminOverview(req, res) {
  try {
    const department = req.user.department;
    const [totalStudents, totalTeachers, subjects] = await Promise.all([
      Student.countDocuments({ department }),
      Teacher.countDocuments({ department }),
      Subject.find({ department }).select('_id').lean(),
    ]);
    const subjectIds = subjects.map((subject) => subject._id);
    const departmentSubjects = { subject: { $in: subjectIds } };
    const [totalSessions, totalMarked] = await Promise.all([
      AttendanceSession.countDocuments(departmentSubjects),
      Attendance.countDocuments({ ...departmentSubjects, status: 'present' }),
    ]);

    const { start, end } = dayBounds();
    const todayAttendance = await Attendance.countDocuments({
      ...departmentSubjects,
      status: 'present',
      markedAt: { $gte: start, $lte: end },
    });

    const classes = await Student.distinct('class', { department });
    const below75Lists = [];
    const percentageSamples = [];

    for (const cls of classes) {
      const students = await Student.find({ class: cls, department });
      const sessCount = await AttendanceSession.countDocuments({
        class: cls,
        ...departmentSubjects,
      });
      for (const st of students) {
        const present = await Attendance.countDocuments({
          student: st._id,
          ...departmentSubjects,
          status: 'present',
        });
        const pct = sessCount > 0 ? Math.round((present / sessCount) * 100) : 0;
        if (sessCount > 0) percentageSamples.push(pct);
        if (pct < 75 && sessCount > 0) {
          below75Lists.push({ student: st, class: cls, percentage: pct });
        }
      }
    }

    const averageAttendance =
      percentageSamples.length > 0
        ? Math.round(
            percentageSamples.reduce((sum, n) => sum + n, 0) / percentageSamples.length
          )
        : 0;

    return res.json({
      totalStudents,
      totalTeachers,
      totalSubjects: subjects.length,
      totalSessions,
      totalMarked,
      todayAttendance,
      averageAttendance,
      classes,
      studentsBelow75: below75Lists,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load overview' });
  }
}
