import mongoose from 'mongoose';
import path from 'node:path';
import { unlink } from 'node:fs/promises';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Subject from '../models/Subject.js';
import AttendanceSession from '../models/AttendanceSession.js';
import { resolveProfilePhotoPath } from '../middleware/profilePhotoUpload.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';
import { DEPARTMENTS } from '../utils/academics.js';

const teacherProfileTextFields = [
  'fullName',
  'email',
  'department',
  'mobileNumber',
  'villageName',
  'designation',
  'qualification',
  'specialization',
  'cabinLocation',
  'officeHours',
];

async function removeUploadedProfilePhoto(file) {
  if (!file) return;
  try {
    await unlink(file.path);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Failed to remove invalid teacher profile photo upload', error);
    }
  }
}

async function getAssignedTeacherSubjects(teacher) {
  if (!teacher) return [];
  return Subject.find({
    teacher: teacher._id,
    class: { $in: COMPUTER_CLASSES },
  })
    .select('name code class')
    .sort({ class: 1, code: 1 })
    .lean();
}

function selfTeacherProfileResponse(user, teacher, subjects) {
  return {
    id: user._id,
    fullName: user.fullName || teacher?.name || '',
    teacherId: teacher?.employeeId || '',
    email: user.email,
    department: user.department || teacher?.department || 'Computer Engineering',
    profilePhoto: user.profilePhoto ? '/api/teacher/profile/photo' : null,
    mobileNumber: user.mobileNumber || '',
    villageName: user.villageName || '',
    designation: user.designation || '',
    qualification: user.qualification || '',
    specialization: user.specialization || '',
    experienceYears: user.experienceYears ?? 0,
    cabinLocation: user.cabinLocation || '',
    officeHours: user.officeHours || '',
    assignedSubjects: subjects.map(({ _id, name, code, class: className }) => ({
      id: _id,
      name,
      code,
      class: className,
    })),
  };
}

export async function getTeacherSelfProfile(req, res) {
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'teacher' })
      .select('-passwordHash -password -name')
      .lean();
    if (!user) return res.status(404).json({ message: 'Teacher not found' });

    const teacher = await Teacher.findOne({ user: user._id }).lean();
    const subjects = await getAssignedTeacherSubjects(teacher);
    return res.json({ profile: selfTeacherProfileResponse(user, teacher, subjects) });
  } catch (error) {
    console.error('Failed to fetch teacher self-profile', error);
    return res.status(500).json({ message: 'Failed to fetch teacher profile' });
  }
}

export async function listAssignedSubjects(req, res) {
  try {
    const teacher = await Teacher.findOne({ user: req.user._id }).select('_id department');
    if (!teacher) return res.status(404).json({ message: 'Teacher profile not found' });

    const subjects = await Subject.find({
      teacher: teacher._id,
      department: teacher.department,
    })
      .select('name code class semester department')
      .sort({ class: 1, semester: 1, code: 1 })
      .lean();
    return res.json(subjects);
  } catch (error) {
    console.error('Failed to fetch assigned subjects', error);
    return res.status(500).json({ message: 'Failed to fetch assigned subjects' });
  }
}

export async function getTeacherSelfProfilePhoto(req, res, next) {
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'teacher' })
      .select('profilePhoto');
    if (!user?.profilePhoto) return res.status(404).json({ message: 'Profile photo not found' });

    return res.sendFile(
      resolveProfilePhotoPath(user.profilePhoto),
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
    console.error('Failed to load teacher self-profile photo', error);
    return res.status(500).json({ message: 'Failed to load profile photo' });
  }
}

export async function updateTeacherSelfProfile(req, res) {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
  const allowedFields = new Set([...teacherProfileTextFields, 'experienceYears']);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    await removeUploadedProfilePhoto(req.file);
    return res.status(400).json({ message: 'Only teacher profile details can be updated' });
  }

  const updates = {};
  for (const field of teacherProfileTextFields) {
    if (!Object.hasOwn(body, field)) continue;
    if (typeof body[field] !== 'string') {
      await removeUploadedProfilePhoto(req.file);
      return res.status(400).json({ message: `${field} must be a string` });
    }
    const value = body[field].trim();
    updates[field] = field === 'email' ? value.toLowerCase() : value;
  }
  if (Object.hasOwn(updates, 'fullName') && !updates.fullName) {
    await removeUploadedProfilePhoto(req.file);
    return res.status(400).json({ message: 'Full name is required' });
  }
  if (Object.hasOwn(updates, 'email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
    await removeUploadedProfilePhoto(req.file);
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (Object.hasOwn(updates, 'department') && !DEPARTMENTS.includes(updates.department)) {
    await removeUploadedProfilePhoto(req.file);
    return res.status(400).json({ message: 'Select a valid department' });
  }
  if (updates.mobileNumber && !/^\d{10}$/.test(updates.mobileNumber)) {
    await removeUploadedProfilePhoto(req.file);
    return res.status(400).json({ message: 'Mobile number must be exactly 10 digits' });
  }
  if (Object.hasOwn(body, 'experienceYears')) {
    const rawExperienceYears = body.experienceYears;
    const isValidExperienceInput =
      typeof rawExperienceYears === 'number'
        ? Number.isInteger(rawExperienceYears)
        : typeof rawExperienceYears === 'string' && /^\d+$/.test(rawExperienceYears.trim());
    const experienceYears = Number(rawExperienceYears);
    if (!isValidExperienceInput || !Number.isInteger(experienceYears) || experienceYears < 0) {
      await removeUploadedProfilePhoto(req.file);
      return res.status(400).json({ message: 'Experience must be a non-negative whole number' });
    }
    updates.experienceYears = experienceYears;
  }
  if (Object.keys(updates).length === 0 && !req.file) {
    return res.status(400).json({ message: 'Provide at least one profile detail or photo to update' });
  }

  let userSaved = false;
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'teacher' });
    if (!user) {
      await removeUploadedProfilePhoto(req.file);
      return res.status(404).json({ message: 'Teacher not found' });
    }
    if (updates.email && updates.email !== user.email) {
      const emailInUse = await User.exists({ email: updates.email, _id: { $ne: user._id } });
      if (emailInUse) {
        await removeUploadedProfilePhoto(req.file);
        return res.status(409).json({ message: 'Email is already in use' });
      }
    }
    const oldProfilePhoto = user.profilePhoto;
    Object.assign(user, updates);
    if (req.file) {
      user.profilePhoto = path.posix.join('uploads', 'profile-photos', path.basename(req.file.path));
    }
    await user.save();
    userSaved = true;

    let teacher = await Teacher.findOne({ user: user._id });
    if (teacher) {
      if (Object.hasOwn(updates, 'fullName')) teacher.name = updates.fullName;
      if (Object.hasOwn(updates, 'email')) teacher.email = updates.email;
      if (Object.hasOwn(updates, 'department')) teacher.department = updates.department;
    }
    if (
      teacher &&
      ['fullName', 'email', 'department'].some((field) => Object.hasOwn(updates, field))
    ) {
      await teacher.save();
    }
    if (req.file && oldProfilePhoto) {
      try {
        await unlink(resolveProfilePhotoPath(oldProfilePhoto));
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.error('Failed to remove old teacher profile photo', error);
        }
      }
    }

    teacher = teacher?.toObject ? teacher.toObject() : teacher;
    const subjects = await getAssignedTeacherSubjects(teacher);
    return res.json({ profile: selfTeacherProfileResponse(user, teacher, subjects) });
  } catch (error) {
    if (req.file && !userSaved) await removeUploadedProfilePhoto(req.file);
    console.error('Failed to update teacher self-profile', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Email is already in use' });
    }
    return res.status(500).json({ message: 'Failed to update teacher profile' });
  }
}

export async function listTeachers(req, res) {
  try {
    const { department, search } = req.query;
    const filter = {};
    if (req.user.role === 'admin') {
      filter.department = req.user.department;
    } else if (department) {
      filter.department = department;
    }
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { employeeId: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }
    const teachers = await Teacher.find(filter)
      .populate('user', 'email role')
      .populate({
        path: 'subjects',
        select: 'name code class',
        match: { department: req.user.department },
      })
      .sort({ name: 1 });
    return res.json(teachers);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch teachers' });
  }
}

export async function listStudentTeacherDirectory(req, res) {
  try {
    const filter = { role: 'teacher' };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const teachers = await User.find(filter)
      .select('fullName teacherId')
      .populate('teacherId', 'employeeId name')
      .sort({ fullName: 1 })
      .lean();
    return res.json(teachers.map((teacher) => ({
      _id: teacher._id,
      fullName: teacher.fullName || teacher.teacherId?.name || '',
      teacherId: teacher.teacherId?.employeeId || '',
    })));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch teacher directory' });
  }
}

export async function getTeacher(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const teacher = await Teacher.findOne(filter)
      .populate('user', 'email role department')
      .populate({
        path: 'subjects',
        select: 'name code class',
        ...(req.user.role === 'admin' ? { match: { department: req.user.department } } : {}),
      });
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    if (req.user.role === 'admin' && teacher.user?.department &&
        teacher.user.department !== req.user.department) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    return res.json(teacher);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch teacher' });
  }
}

export async function getTeacherProfileById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Teacher not found' });
  }

  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: 'teacher',
      ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
    })
      .select('-passwordHash -password -name')
      .lean();
    if (!user) return res.status(404).json({ message: 'Teacher not found' });

    const teacher = await Teacher.findOne({ user: user._id }).lean();
    const subjects = teacher
      ? await Subject.find({
          teacher: teacher._id,
          class: { $in: COMPUTER_CLASSES },
          ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
        })
          .select('name code class')
          .sort({ class: 1, code: 1 })
          .lean()
      : [];

    return res.json({
      profile: {
        id: user._id,
        fullName: user.fullName || teacher?.name || '',
        email: user.email,
        teacherId: teacher?.employeeId || '',
        department: user.department || teacher?.department || '',
        profilePhoto: user.profilePhoto ? `/api/teachers/${user._id}/profile/photo` : null,
        mobileNumber: user.mobileNumber || '',
        ...(req.user.role === 'admin' && user.villageName
          ? { villageName: user.villageName }
          : {}),
        qualification: user.qualification || '',
        designation: user.designation || '',
        specialization: user.specialization || '',
        experienceYears: user.experienceYears ?? 0,
        cabinLocation: user.cabinLocation || '',
        officeHours: user.officeHours || '',
        createdAt: user.createdAt,
        assignedSubjects: subjects.map(({ _id, name, code, class: className }) => ({
          id: _id,
          name,
          code,
          class: className,
        })),
      },
    });
  } catch (error) {
    console.error('Failed to fetch teacher profile by ID', error);
    return res.status(500).json({ message: 'Failed to fetch teacher profile' });
  }
}

export async function getTeacherProfilePhotoById(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Profile photo not found' });
  }

  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: 'teacher',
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
    console.error('Failed to load teacher profile photo', error);
    return res.status(500).json({ message: 'Failed to load profile photo' });
  }
}

export async function createTeacher(req, res) {
  try {
    const { name, email, password, employeeId } = req.body;
    if (!name || !email || !password || !employeeId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const selectedDepartment = req.user.department;
    if (!DEPARTMENTS.includes(selectedDepartment)) {
      return res.status(400).json({ message: 'Admin account must have a valid department' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already exists' });
    const dup = await Teacher.findOne({ employeeId });
    if (dup) return res.status(409).json({ message: 'Employee ID exists' });

    const user = await User.create({
      fullName: name,
      email,
      passwordHash: password,
      role: 'teacher',
      department: selectedDepartment,
      accountStatus: 'approved',
    });
    const teacher = await Teacher.create({
      user: user._id,
      employeeId,
      name,
      email,
      department: selectedDepartment,
    });
    user.teacherId = teacher._id;
    await user.save();
    return res.status(201).json(teacher);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create teacher' });
  }
}

export async function updateTeacher(req, res) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'admin') filter.department = req.user.department;
    const teacher = await Teacher.findOne(filter);
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    const { name, employeeId, department, email, subjectIds } = req.body;
    if (req.user.role === 'admin' && department !== undefined && department !== req.user.department) {
      return res.status(403).json({ message: 'You can only manage teachers in your department' });
    }
    if (department !== undefined && !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ message: 'Select a valid department' });
    }
    if (req.user.role === 'admin' && Array.isArray(subjectIds)) {
      const assignedCount = await Subject.countDocuments({
        _id: { $in: subjectIds },
        department: req.user.department,
      });
      if (assignedCount !== new Set(subjectIds.map(String)).size) {
        return res.status(403).json({ message: 'You can only assign subjects in your department' });
      }
    }
    const user = await User.findById(teacher.user);
    if (req.user.role === 'admin' && (!user || user.department !== req.user.department)) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    if (name) teacher.name = name;
    if (employeeId) teacher.employeeId = employeeId;
    if (department !== undefined) teacher.department = department;
    if (email) teacher.email = email;
    if (Array.isArray(subjectIds)) teacher.subjects = subjectIds;
    await teacher.save();

    if (user) {
      if (name) user.fullName = name;
      if (email) user.email = email;
      if (department !== undefined) user.department = department;
      await user.save();
    }
    return res.json(teacher);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update teacher' });
  }
}

export async function deleteTeacher(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: 'Teacher not found' });
  }

  try {
    const user = await User.findOne({
      _id: id,
      ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
    });
    if (!user) return res.status(404).json({ message: 'Teacher not found' });
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'This account is not a teacher' });
    }

    const teacher = await Teacher.findOne({ user: user._id });
    if (teacher) {
      if (req.user.role === 'admin' && teacher.department !== req.user.department) {
        return res.status(404).json({ message: 'Teacher not found' });
      }
      await Subject.updateMany(
        {
          teacher: teacher._id,
          ...(req.user.role === 'admin' ? { department: req.user.department } : {}),
        },
        { $set: { teacher: null } }
      );
      const sessionFilter = { teacher: teacher._id, status: 'active' };
      if (req.user.role === 'admin') {
        sessionFilter.subject = {
          $in: await Subject.find({ department: req.user.department }).distinct('_id'),
        };
      }
      await AttendanceSession.updateMany(
        sessionFilter,
        { $set: { status: 'closed' } }
      );
      await Teacher.deleteOne({ _id: teacher._id });
    }
    await User.deleteOne({ _id: user._id });

    return res.json({ message: 'Teacher account removed successfully' });
  } catch (err) {
    console.error('Failed to remove teacher account', err);
    return res.status(500).json({ message: 'Failed to remove teacher account' });
  }
}
