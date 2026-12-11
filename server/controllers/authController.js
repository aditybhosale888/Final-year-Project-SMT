import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import { createStudentAccount } from '../utils/createStudentAccount.js';
import { signToken } from '../utils/jwt.js';
import { isComputerClass } from '../utils/computerClasses.js';
import { DEPARTMENTS, isSemesterForClass } from '../utils/academics.js';

function userResponse(user) {
  const fullName = user.fullName || user.name;
  const profilePhotoUrl = user.profilePhotoFileId
    ? `/api/files/profile-photo/${user._id}`
    : null;
  return {
    _id: user._id,
    id: user._id,
    fullName,
    name: fullName,
    email: user.email,
    adminId: user.adminId,
    role: user.role,
    studentId: user.studentId,
    teacherId: user.teacherId,
    rollNumber: user.rollNumber || '',
    department: typeof user.department === 'string' && user.department.trim()
      ? user.department
      : 'Computer Engineering',
    class: typeof user.class === 'string' ? user.class : '',
    semester: user.semester ?? null,
    mobile: user.mobileNumber || '',
    parentMobile: user.parentMobileNumber || '',
    village: user.villageName || '',
    address: user.address || '',
    dob: user.dateOfBirth || null,
    gender: user.gender || '',
    bloodGroup: user.bloodGroup || '',
    designation: user.designation || '',
    qualification: user.qualification || '',
    specialization: user.specialization || '',
    experience: user.experienceYears ?? 0,
    cabinLocation: user.cabinLocation || '',
    officeHours: user.officeHours || '',
    assignedSubjects: [],
    hasProfilePhoto: Boolean(user.profilePhotoFileId),
    profilePhotoUrl,
    hasIdCard: Boolean(user.idCardFileId),
    mobileNumber: user.mobileNumber || '',
    parentMobileNumber: user.parentMobileNumber || '',
    villageName: user.villageName || '',
    dateOfBirth: user.dateOfBirth || null,
    experienceYears: user.experienceYears ?? 0,
    updatedAt: user.updatedAt,
    accountStatus: user.accountStatus || 'approved',
    profilePhoto: profilePhotoUrl,
  };
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

export async function register(req, res) {
  const fullName = String(req.body.fullName || req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const rollNumber = String(req.body.rollNumber || '').trim();
  const className = String(req.body.class || '').trim();
  const department = String(req.body.department || 'Computer Engineering').trim();
  const semester = Number(req.body.semester);

  if (req.body.role !== undefined && req.body.role !== 'student') {
    return res.status(403).json({ message: 'Only students can self-register' });
  }
  if (!fullName || !email || !password || !rollNumber || !className) {
    return res.status(400).json({ message: 'Complete all required registration fields' });
  }
  if (!isComputerClass(className)) {
    return res.status(400).json({ message: 'Select a valid Computer Department year' });
  }
  if (!DEPARTMENTS.includes(department)) {
    return res.status(400).json({ message: 'Select a valid department' });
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
  if (!req.file) {
    return res.status(400).json({ message: 'A college ID card image is required' });
  }

  try {
    const [existingEmail, existingUserRoll, existingStudentRoll] = await Promise.all([
      User.exists({ email }),
      User.exists({ rollNumber }),
      Student.exists({ rollNumber }),
    ]);
    if (existingEmail) return res.status(409).json({ message: 'Email already registered' });
    if (existingUserRoll || existingStudentRoll) {
      return res.status(409).json({ message: 'Roll number already registered' });
    }

    await createStudentAccount({
      fullName,
      email,
      password,
      rollNumber,
      department,
      class: className,
      semester,
      idCardFile: req.file,
    });

    return res.status(201).json({
      message: 'Registration submitted with ID card. Waiting for admin approval.',
      accountStatus: 'pending',
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: 'Email or roll number already registered' });
    }
    console.error('Student registration failed', error);
    return res.status(500).json({ message: 'Registration failed. Please try again.' });
  }
}

export async function login(req, res) {
  const identifier = String(req.body.identifier || req.body.email || '').trim();
  const role = req.body.role;
  const password = String(req.body.password || '');
  if (!['student', 'teacher'].includes(role)) {
    return res.status(400).json({ message: 'Select student or teacher sign in' });
  }
  if (!identifier || !password) {
    return res.status(400).json({ message: 'Email or ID and password are required' });
  }

  try {
    const email = identifier.toLowerCase();
    const credentialFields = '+passwordHash +password +name +idCardFileId +idCardUrl';
    let user;

    if (role === 'student') {
      user = await User.findOne({
        role,
        $or: [{ email }, { rollNumber: identifier }],
      }).select(credentialFields);
      if (!user) {
        const student = await Student.findOne({ rollNumber: identifier }).select('user');
        if (student) {
          user = await User.findOne({ _id: student.user, role }).select(credentialFields);
        }
      }
    } else {
      user = await User.findOne({ role, email }).select(credentialFields);
      if (!user) {
        const teacher = await Teacher.findOne({ employeeId: identifier }).select('user');
        if (teacher) {
          user = await User.findOne({ _id: teacher.user, role }).select(credentialFields);
        }
      }
    }

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.role === 'student') {
      const isPreApprovalAccount =
        !user.accountStatus ||
        (user.accountStatus === 'pending' &&
          !user.idCardFileId &&
          !user.idCardUrl &&
          !user.idCardUploadedAt);
      if (isPreApprovalAccount) {
        user.accountStatus = 'approved';
        if (!user.fullName && user.name) user.fullName = user.name;
        await user.save();
      }

      if (user.accountStatus === 'pending') {
        return res.status(403).json({
          message: 'Your account is awaiting approval from an administrator.',
          accountStatus: 'pending',
        });
      }
      if (user.accountStatus === 'rejected') {
        const reason = user.rejectionReason?.trim();
        return res.status(403).json({
          message: reason
            ? `Your registration was rejected: ${reason}`
            : 'Your registration was rejected. Contact an administrator.',
          accountStatus: 'rejected',
          rejectionReason: reason || '',
        });
      }
      if (user.accountStatus !== 'approved') {
        return res.status(403).json({
          message: 'Your account is not approved to sign in.',
          accountStatus: user.accountStatus,
        });
      }
    }
    if (user.role === 'teacher' && user.accountStatus && user.accountStatus !== 'approved') {
      return res.status(403).json({ message: 'Your teacher account is not approved to sign in.' });
    }

    const token = signToken(user._id);
    return res.json({ token, user: userResponse(user) });
  } catch (error) {
    console.error('Login failed', error);
    return res.status(500).json({ message: 'Login failed' });
  }
}

export async function adminLogin(req, res) {
  const identifier = String(req.body.identifier || req.body.email || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !password) {
    return res.status(400).json({ message: 'Admin email or ID and password are required' });
  }

  try {
    const user = await User.findOne({
      role: 'admin',
      $or: [
        { email: identifier.toLowerCase() },
        { adminId: identifier.toUpperCase() },
      ],
    }).select('+passwordHash +password +name');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }
    if (user.accountStatus && user.accountStatus !== 'approved') {
      return res.status(403).json({ message: 'This admin account is not approved to sign in.' });
    }

    const department = DEPARTMENTS.includes(user.department)
      ? user.department
      : 'Computer Engineering';
    const token = signToken(user._id, { department });
    return res.json({ token, user: userResponse(user) });
  } catch (error) {
    console.error('Admin login failed', error);
    return res.status(500).json({ message: 'Admin login failed' });
  }
}

export async function me(req, res) {
  return res.json({ user: userResponse(req.user) });
}

export async function updateProfile(req, res) {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
  const allowedFields = new Set(['fullName', 'email']);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return res.status(400).json({
      message: 'Only full name and email can be updated in profile settings',
    });
  }

  const hasFullName = Object.hasOwn(body, 'fullName');
  const hasEmail = Object.hasOwn(body, 'email');
  if (!hasFullName && !hasEmail) {
    return res.status(400).json({ message: 'Provide a name or email to update' });
  }

  const fullName = hasFullName && typeof body.fullName === 'string'
    ? body.fullName.trim()
    : undefined;
  const email = hasEmail && typeof body.email === 'string'
    ? body.email.trim().toLowerCase()
    : undefined;
  if (hasFullName && !fullName) {
    return res.status(400).json({ message: 'Full name is required' });
  }
  if (hasEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }

  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (email && email !== user.email) {
      const emailInUse = await User.exists({ email, _id: { $ne: user._id } });
      if (emailInUse) return res.status(409).json({ message: 'Email is already in use' });
      user.email = email;
    }
    if (fullName) user.fullName = fullName;
    await user.save();

    if (user.role === 'student') {
      const student = await Student.findOne({ user: user._id });
      if (student) {
        if (fullName) student.name = fullName;
        if (email) student.email = user.email;
        await student.save();
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: user._id });
      if (teacher) {
        if (fullName) teacher.name = fullName;
        if (email) teacher.email = user.email;
        await teacher.save();
      }
    }

    return res.json({ user: userResponse(user) });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: 'Email is already in use' });
    }
    console.error('Profile update failed', error);
    return res.status(500).json({ message: 'Failed to update profile' });
  }
}

export async function changePassword(req, res) {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {};
  const currentPassword = typeof body.currentPassword === 'string'
    ? body.currentPassword
    : '';
  const newPassword = typeof body.newPassword === 'string'
    ? body.newPassword
    : '';
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new passwords are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }

  try {
    const user = await User.findById(req.user._id).select('+passwordHash +password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.passwordHash = newPassword;
    user.password = undefined;
    await user.save();
    return res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Password change failed', error);
    return res.status(500).json({ message: 'Failed to change password' });
  }
}
