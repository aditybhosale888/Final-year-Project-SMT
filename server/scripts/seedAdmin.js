import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import { DEPARTMENTS } from '../utils/academics.js';

function getInitialAdmin() {
  const fullName = String(process.env.INITIAL_ADMIN_NAME || '').trim();
  const email = String(process.env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.INITIAL_ADMIN_PASSWORD || '');
  const adminId = String(process.env.INITIAL_ADMIN_ID || '').trim().toUpperCase();
  const department = String(
    process.env.INITIAL_ADMIN_DEPARTMENT || 'Computer Engineering'
  ).trim();

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('INITIAL_ADMIN_EMAIL must be a valid email address');
  }
  if (!DEPARTMENTS.includes(department)) {
    throw new Error('INITIAL_ADMIN_DEPARTMENT must be one of the configured departments');
  }

  return { fullName, email, password, adminId, department };
}

async function seedAdmin() {
  const initialAdmin = getInitialAdmin();
  await connectDB();

  let existingUser = initialAdmin.email
    ? await User.findOne({ email: initialAdmin.email })
    : null;
  if (!existingUser && !initialAdmin.email) {
    const admins = await User.find({ role: 'admin' }).limit(2);
    if (admins.length > 1) {
      throw new Error('Set INITIAL_ADMIN_EMAIL when more than one admin account exists');
    }
    existingUser = admins[0] || null;
  }

  if (existingUser) {
    if (existingUser.role !== 'admin') {
      throw new Error('INITIAL_ADMIN_EMAIL already belongs to a non-admin user');
    }
    if (!DEPARTMENTS.includes(existingUser.department)) {
      existingUser.department = initialAdmin.department;
      await existingUser.save();
      console.log(
        `Updated admin account ${existingUser.email} department to ${initialAdmin.department}`
      );
      return;
    }
    console.log(`Admin account ${existingUser.email} already has a valid department; no changes made`);
    return;
  }

  if (!initialAdmin.fullName || !initialAdmin.email || !initialAdmin.password) {
    throw new Error(
      'Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD to create an admin'
    );
  }
  if (initialAdmin.password.length < 12) {
    throw new Error('INITIAL_ADMIN_PASSWORD must be at least 12 characters');
  }

  if (initialAdmin.adminId && (await User.exists({ adminId: initialAdmin.adminId }))) {
    throw new Error('INITIAL_ADMIN_ID is already assigned');
  }

  await User.create({
    fullName: initialAdmin.fullName,
    email: initialAdmin.email,
    passwordHash: initialAdmin.password,
    adminId: initialAdmin.adminId || undefined,
    role: 'admin',
    department: initialAdmin.department,
    accountStatus: 'approved',
  });
  console.log(`Created initial admin account ${initialAdmin.email}`);
}

seedAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
