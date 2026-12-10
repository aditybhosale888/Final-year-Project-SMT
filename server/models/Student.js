import mongoose from 'mongoose';
import { DEPARTMENTS } from '../utils/academics.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    rollNumber: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    department: {
      type: String,
      trim: true,
      enum: DEPARTMENTS,
      default: 'Computer Engineering',
    },
    class: { type: String, required: true, trim: true, enum: COMPUTER_CLASSES },
    semester: { type: Number, min: 1, max: 6 },
  },
  { timestamps: true }
);

studentSchema.index({ class: 1 });

export default mongoose.model('Student', studentSchema);
