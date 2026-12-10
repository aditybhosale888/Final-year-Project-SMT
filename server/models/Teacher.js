import mongoose from 'mongoose';
import { DEPARTMENTS } from '../utils/academics.js';

const teacherSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    department: {
      type: String,
      trim: true,
      enum: DEPARTMENTS,
      default: 'Computer Engineering',
    },
    subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  },
  { timestamps: true }
);

export default mongoose.model('Teacher', teacherSchema);
