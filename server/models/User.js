import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { DEPARTMENTS } from '../utils/academics.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, required: function requiredForNewUser() { return this.isNew; } },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    adminId: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
    passwordHash: {
      type: String,
      required: function requiredForNewUser() { return this.isNew; },
      select: false,
    },

    role: {
      type: String,
      enum: ['student', 'teacher', 'admin'],
      default: 'student',
      required: true,
    },

    rollNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      required: function requiredForNewStudent() {
        return this.isNew && this.role === 'student';
      },
    },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', default: null },
    department: { type: String, trim: true, enum: DEPARTMENTS, default: 'Computer Engineering' },
    class: { type: String, trim: true, enum: [...COMPUTER_CLASSES, ''], default: '' },
    semester: { type: Number, min: 1, max: 6 },
    idCardFileId: { type: mongoose.Schema.Types.ObjectId, default: null, select: false },
    idCardContentType: { type: String, default: null, select: false },
    idCardUrl: { type: String, default: null, select: false },
    idCardUploadedAt: { type: Date, default: null },
    accountStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: function defaultAccountStatus() {
        return this.role === 'student' ? 'pending' : 'approved';
      },
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: '' },
    profilePhotoFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    profilePhotoContentType: { type: String, default: null, select: false },
    mobileNumber: { type: String, trim: true, default: '' },
    parentMobileNumber: { type: String, trim: true, default: '' },
    villageName: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''],
      default: '',
    },
    qualification: { type: String, trim: true, default: '' },
    designation: { type: String, trim: true, default: '' },
    specialization: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, min: 0, default: 0 },
    cabinLocation: { type: String, trim: true, default: '' },
    officeHours: { type: String, trim: true, default: '' },
    name: { type: String, trim: true, select: false },
    password: { type: String, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, result) {
        result.hasProfilePhoto = Boolean(result.profilePhotoFileId);
        result.profilePhotoUrl = result.profilePhotoFileId
          ? `/api/files/profile-photo/${result._id}`
          : null;
        result.profilePhoto = result.profilePhotoUrl;
        result.hasIdCard = Boolean(result.idCardFileId);
        delete result.profilePhotoFileId;
        delete result.profilePhotoContentType;
        delete result.idCardFileId;
        delete result.idCardContentType;
        delete result.idCardUrl;
        return result;
      },
    },
  }
);

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('passwordHash')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 10);
  }
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  const hash = this.passwordHash || this.password;
  if (!hash) return false;
  return bcrypt.compare(candidate, hash);
};

export default mongoose.model('User', userSchema);
