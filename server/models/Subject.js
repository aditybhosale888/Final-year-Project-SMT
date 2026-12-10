import mongoose from 'mongoose';
import { DEPARTMENTS, SESSION_TYPES } from '../utils/academics.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';

const subjectSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    department: { type: String, trim: true, enum: DEPARTMENTS, default: 'Computer Engineering' },
    class: { type: String, required: true, trim: true, enum: COMPUTER_CLASSES },
    semester: { type: Number, min: 1, max: 6, required: true },
    sessionType: { type: String, enum: SESSION_TYPES, default: 'Theory' },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', default: null },
  },
  { timestamps: true }
);

subjectSchema.index({ class: 1, code: 1 });

export default mongoose.model('Subject', subjectSchema);
