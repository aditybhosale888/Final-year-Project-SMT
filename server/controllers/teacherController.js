import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Subject from '../models/Subject.js';
import AttendanceSession from '../models/AttendanceSession.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';
import { DEPARTMENTS } from '../utils/academics.js';
import { deleteFromGridFS, streamFromGridFS, uploadToGridFS } from '../utils/gridfs.js';
import { profileResponse, sameDepartment } from '../utils/profileResponse.js';

const profilePhotoExtensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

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
  return profileResponse(user, {
    teacher,
    assignedSubjects: subjects.map(({ _id, name, code, class: className }) => ({
      id: _id,
      name,
      code,
      class: className,
    })),
  });
}

export async function getTeacherSelfProfile(req, res) {
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'teacher' })
      .select('+idCardFileId')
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

export async function getTeacherSelfProfilePhoto(req, res) {
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'teacher' })
      .select('profilePhotoFileId');
    if (!user?.profilePhotoFileId) return res.status(404).json({ message: 'Profile photo not found' });
    return await streamFromGridFS(user.profilePhotoFileId, res);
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
    return res.status(400).json({ message: 'Only teacher profile details can be updated' });
  }

  const updates = {};
  for (const field of teacherProfileTextFields) {
    if (!Object.hasOwn(body, field)) continue;
    if (typeof body[field] !== 'string') {
      return res.status(400).json({ message: `${field} must be a string` });
    }
    const value = body[field].trim();
    updates[field] = field === 'email' ? value.toLowerCase() : value;
  }
  if (Object.hasOwn(updates, 'fullName') && !updates.fullName) {
    return res.status(400).json({ message: 'Full name is required' });
  }
  if (Object.hasOwn(updates, 'email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (Object.hasOwn(updates, 'department') && !DEPARTMENTS.includes(updates.department)) {
    return res.status(400).json({ message: 'Select a valid department' });
  }
  if (updates.mobileNumber && !/^\d{10}$/.test(updates.mobileNumber)) {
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
      return res.status(400).json({ message: 'Experience must be a non-negative whole number' });
    }
    updates.experienceYears = experienceYears;
  }
  if (Object.keys(updates).length === 0 && !req.file) {
    return res.status(400).json({ message: 'Provide at least one profile detail or photo to update' });
  }

  let userSaved = false;
  let uploadedPhotoId = null;
  try {
    const user = await User.findOne({ _id: req.user._id, role: 'teacher' });
    if (!user) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    if (updates.email && updates.email !== user.email) {
      const emailInUse = await User.exists({ email: updates.email, _id: { $ne: user._id } });
      if (emailInUse) {
        return res.status(409).json({ message: 'Email is already in use' });
      }
    }
    const oldProfilePhotoId = user.profilePhotoFileId;
    Object.assign(user, updates);
    if (req.file) {
      const extension = profilePhotoExtensions[req.file.mimetype];
      if (!extension) throw new Error('Unsupported profile photo image type');
      const uploadedPhoto = await uploadToGridFS(
        req.file.buffer,
        `${randomUUID()}${extension}`,
        req.file.mimetype,
        { purpose: 'profile-photo', userId: user._id }
      );
      uploadedPhotoId = uploadedPhoto.fileId;
      user.profilePhotoFileId = uploadedPhoto.fileId;
      user.profilePhotoContentType = uploadedPhoto.contentType;
    }
    await user.save();
    userSaved = true;
    if (req.file && oldProfilePhotoId) await deleteFromGridFS(oldProfilePhotoId);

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
    teacher = teacher?.toObject ? teacher.toObject() : teacher;
    const subjects = await getAssignedTeacherSubjects(teacher);
    return res.json({ profile: selfTeacherProfileResponse(user, teacher, subjects) });
  } catch (error) {
    if (uploadedPhotoId && !userSaved) await deleteFromGridFS(uploadedPhotoId);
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
      .populate('user', 'email role profilePhotoFileId updatedAt')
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
      .select('fullName teacherId profilePhotoFileId updatedAt')
      .populate('teacherId', 'employeeId name')
      .sort({ fullName: 1 })
      .lean();
    return res.json(teachers.map((teacher) => ({
      _id: teacher._id,
      fullName: teacher.fullName || teacher.teacherId?.name || '',
      teacherId: teacher.teacherId?.employeeId || '',
      hasProfilePhoto: Boolean(teacher.profilePhotoFileId),
      profilePhotoUrl: teacher.profilePhotoFileId
        ? `/api/files/profile-photo/${teacher._id}`
        : null,
      profilePhoto: teacher.profilePhotoFileId
        ? `/api/files/profile-photo/${teacher._id}`
        : null,
      updatedAt: teacher.updatedAt,
    })));
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch teacher directory' });
  }
}

export async function getTeacher(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid teacher ID' });
  }

  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate({
        path: 'subjects',
        select: 'name code class',
        ...(req.user.role === 'admin'
          ? { match: { department: String(req.user.department || '').trim() } }
          : {}),
      });
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
    const user = await User.findById(teacher.user).select('+idCardFileId');
    if (!user) return res.status(404).json({ message: 'Teacher not found' });
    if (
      req.user.role === 'admin' &&
      (!sameDepartment(teacher.department, req.user.department) ||
        !sameDepartment(user.department, req.user.department))
    ) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    const profile = profileResponse(user, {
      teacher,
      assignedSubjects: (teacher.subjects || []).map(({ _id, name, code, class: className }) => ({
        id: _id,
        name,
        code,
        class: className,
      })),
    });
    return res.json({ ...teacher.toObject(), user: profile, profile });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch teacher' });
  }
}

export async function getTeacherProfileById(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid teacher ID' });
  }

  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: 'teacher',
    })
      .select('+idCardFileId');
    if (
      !user ||
      (req.user.role === 'admin' &&
        !sameDepartment(user.department, req.user.department))
    ) return res.status(404).json({ message: 'Teacher not found' });

    const teacher = await Teacher.findOne({ user: user._id }).lean();
    const subjects = teacher
      ? await Subject.find({
          teacher: teacher._id,
          class: { $in: COMPUTER_CLASSES },
          ...(req.user.role === 'admin'
            ? { department: String(req.user.department || '').trim() }
            : {}),
        })
          .select('name code class')
          .sort({ class: 1, code: 1 })
          .lean()
      : [];

    return res.json({
      profile: profileResponse(user, {
        teacher,
        assignedSubjects: subjects.map(({ _id, name, code, class: className }) => ({
          id: _id,
          name,
          code,
          class: className,
        })),
      }),
    });
  } catch (error) {
    console.error('Failed to fetch teacher profile by ID', error);
    return res.status(500).json({ message: 'Failed to fetch teacher profile' });
  }
}

export async function getTeacherProfilePhotoById(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid teacher ID' });
  }

  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: 'teacher',
    }).select('profilePhotoFileId department');
    if (
      user &&
      req.user.role === 'admin' &&
      !sameDepartment(user.department, req.user.department)
    ) return res.status(404).json({ message: 'Profile photo not found' });
    if (!user?.profilePhotoFileId) return res.status(404).json({ message: 'Profile photo not found' });
    return await streamFromGridFS(user.profilePhotoFileId, res);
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
    }).select('+idCardFileId');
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
    await Promise.all([
      deleteFromGridFS(user.idCardFileId),
      deleteFromGridFS(user.profilePhotoFileId),
    ]);
    await User.deleteOne({ _id: user._id });

    return res.json({ message: 'Teacher account removed successfully' });
  } catch (err) {
    console.error('Failed to remove teacher account', err);
    return res.status(500).json({ message: 'Failed to remove teacher account' });
  }
}
