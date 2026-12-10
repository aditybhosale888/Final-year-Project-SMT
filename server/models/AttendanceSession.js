import mongoose from 'mongoose';
import { DEPARTMENTS } from '../utils/academics.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';

const attendanceSessionSchema = new mongoose.Schema(
  {
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    department: { type: String, required: true, trim: true, enum: DEPARTMENTS },
    class: { type: String, required: true, trim: true, enum: COMPUTER_CLASSES },
    semester: { type: Number, required: true },
    roomNumber: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    startTime: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    totalPresent: { type: Number, default: 0 },
    sessionToken: { type: String, required: true, unique: true },
    status: { type: String, enum: ['active', 'closed', 'expired'], default: 'active' },
  },
  { timestamps: true }
);

attendanceSessionSchema.index({ teacher: 1, status: 1 });
attendanceSessionSchema.index({ expiresAt: 1 });

export default mongoose.model('AttendanceSession', attendanceSessionSchema);
