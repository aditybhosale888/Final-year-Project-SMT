import Subject from '../models/Subject.js';
import Teacher from '../models/Teacher.js';
import { isComputerClass } from '../utils/computerClasses.js';
import { DEPARTMENTS, isSemesterForClass, SESSION_TYPES } from '../utils/academics.js';

export async function listSubjects(req, res) {
  try {
    const { class: className, department, teacherId } = req.query;
    const filter = {};
    if (className) filter.class = className;
    if (req.user.role === 'admin') {
      filter.department = req.user.department;
    } else if (department) {
      filter.department = department;
    }
    if (req.user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: req.user._id }).select('_id');
      if (!teacher) return res.json([]);
      filter.teacher = teacher._id;
    } else if (teacherId) {
      filter.teacher = teacherId;
    }
    const subjects = await Subject.find(filter)
      .populate({
        path: 'teacher',
        select: 'name employeeId',
        ...(req.user.role === 'admin' ? { match: { department: req.user.department } } : {}),
      })
      .sort({ code: 1 });
    return res.json(subjects);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch subjects' });
  }
}

export async function getSubject(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const subject = await Subject.findOne(filter).populate({
      path: 'teacher',
      select: 'name employeeId',
      ...(req.user.role === 'admin' ? { match: { department: req.user.department } } : {}),
    });
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    return res.json(subject);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch subject' });
  }
}

export async function createSubject(req, res) {
  try {
    const {
      code,
      name,
      class: className,
      semester,
      sessionType = 'Theory',
      teacherId,
    } = req.body;
    if (!code || !name || !className || semester === undefined) {
      return res.status(400).json({ message: 'Code, name, class, and semester are required' });
    }
    if (!isComputerClass(className)) {
      return res.status(400).json({ message: 'Select a valid Computer Department year' });
    }
    const department = req.user.department;
    if (!DEPARTMENTS.includes(department)) {
      return res.status(400).json({ message: 'Admin account must have a valid department' });
    }
    if (!isSemesterForClass(className, semester)) {
      return res.status(400).json({ message: 'Select a semester for the selected class' });
    }
    if (!SESSION_TYPES.includes(sessionType)) {
      return res.status(400).json({ message: 'Select a valid session type' });
    }
    if (teacherId) {
      const teacher = await Teacher.findOne({ _id: teacherId, department });
      if (!teacher) {
        return res.status(400).json({ message: 'Select a teacher in your department' });
      }
    }
    const subject = await Subject.create({
      code,
      name,
      department,
      class: className,
      semester: Number(semester),
      sessionType,
      teacher: teacherId || null,
    });
    if (teacherId) {
      await Teacher.findOneAndUpdate(
        { _id: teacherId, department },
        { $addToSet: { subjects: subject._id } }
      );
    }
    return res.status(201).json(subject);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Subject code already exists' });
    }
    return res.status(500).json({ message: 'Failed to create subject' });
  }
}

export async function updateSubject(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const subject = await Subject.findOne(filter);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    const {
      code,
      name,
      department,
      class: className,
      semester,
      sessionType,
      teacherId,
    } = req.body;
    if (req.user.role === 'admin' && department !== undefined && department !== req.user.department) {
      return res.status(403).json({ message: 'You can only manage subjects in your department' });
    }
    if (className !== undefined && !isComputerClass(className)) {
      return res.status(400).json({ message: 'Select a valid Computer Department year' });
    }
    if (department !== undefined && !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ message: 'Select a valid department' });
    }
    const updatedClass = className === undefined ? subject.class : className;
    const updatedSemester = semester === undefined ? subject.semester : Number(semester);
    if (
      (className !== undefined || semester !== undefined) &&
      !isSemesterForClass(updatedClass, updatedSemester)
    ) {
      return res.status(400).json({ message: 'Select a semester for the selected class' });
    }
    if (sessionType !== undefined && !SESSION_TYPES.includes(sessionType)) {
      return res.status(400).json({ message: 'Select a valid session type' });
    }
    if (teacherId) {
      const teacher = await Teacher.findOne({ _id: teacherId, department: subject.department });
      if (!teacher) {
        return res.status(400).json({ message: 'Select a teacher in your department' });
      }
    }
    const oldTeacher = subject.teacher?.toString();
    if (code) subject.code = code;
    if (name) subject.name = name;
    if (department !== undefined) subject.department = department;
    if (className) subject.class = className;
    if (semester !== undefined) subject.semester = Number(semester);
    if (sessionType !== undefined) subject.sessionType = sessionType;
    if (teacherId !== undefined) subject.teacher = teacherId || null;
    await subject.save();

    if (oldTeacher && oldTeacher !== (teacherId || '')) {
      await Teacher.findOneAndUpdate(
        { _id: oldTeacher, department: subject.department },
        { $pull: { subjects: subject._id } }
      );
    }
    if (teacherId) {
      await Teacher.findOneAndUpdate(
        { _id: teacherId, department: subject.department },
        { $addToSet: { subjects: subject._id } }
      );
    }
    return res.json(subject);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update subject' });
  }
}

export async function deleteSubject(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const subject = await Subject.findOne(filter);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });
    if (subject.teacher) {
      await Teacher.findOneAndUpdate(
        {
          _id: subject.teacher,
          ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
        },
        { $pull: { subjects: subject._id } }
      );
    }
    await subject.deleteOne();
    return res.json({ message: 'Subject deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete subject' });
  }
}
