import mongoose from 'mongoose';
import { DEPARTMENTS } from '../utils/academics.js';

const timetableSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'current' },
    department: {
      type: String,
      enum: DEPARTMENTS,
      default: 'Computer Engineering',
      required: true,
    },
    fileName: { type: String, required: true },
    contentType: {
      type: String,
      enum: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
      required: true,
    },
    fileSize: { type: Number, required: true },
    data: { type: Buffer, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Timetable', timetableSchema);
