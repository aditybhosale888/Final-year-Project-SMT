import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import { DEPARTMENTS } from '../utils/academics.js';
import { COMPUTER_CLASSES } from '../utils/computerClasses.js';

const DEFAULT_DEPARTMENT = 'Computer Engineering';
const DEFAULT_CLASS = '3rd Year';

function validDepartment(value) {
  return typeof value === 'string' && DEPARTMENTS.includes(value.trim());
}

function validClass(value) {
  return typeof value === 'string' && COMPUTER_CLASSES.includes(value.trim());
}

async function backfillStudentAcademics() {
  await connectDB();

  const accounts = await User.find({ role: { $in: ['student', 'teacher'] } })
    .select('_id role department class')
    .lean();
  let updatedUsers = 0;
  let updatedStudents = 0;

  for (const account of accounts) {
    const student = account.role === 'student'
      ? await Student.findOne({ user: account._id })
          .select('_id department class')
          .lean()
      : null;
    const department = validDepartment(account.department)
      ? account.department.trim()
      : validDepartment(student?.department)
        ? student.department.trim()
        : DEFAULT_DEPARTMENT;
    const className = validClass(account.class)
      ? account.class.trim()
      : validClass(student?.class)
        ? student.class.trim()
        : DEFAULT_CLASS;
    const userUpdates = {};
    if (!validDepartment(account.department)) userUpdates.department = department;
    if (!validClass(account.class)) userUpdates.class = className;

    if (Object.keys(userUpdates).length) {
      const result = await User.updateOne({ _id: account._id }, { $set: userUpdates });
      updatedUsers += result.modifiedCount;
    }

    if (student) {
      const studentUpdates = {};
      if (!validDepartment(student.department)) studentUpdates.department = department;
      if (!validClass(student.class)) studentUpdates.class = className;
      if (Object.keys(studentUpdates).length) {
        const result = await Student.updateOne(
          { _id: student._id },
          { $set: studentUpdates }
        );
        updatedStudents += result.modifiedCount;
      }
    }
  }

  console.log(`Updated academic fields for ${updatedUsers} user and ${updatedStudents} student document(s).`);
}

backfillStudentAcademics()
  .catch((error) => {
    console.error('Student academic data backfill failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
