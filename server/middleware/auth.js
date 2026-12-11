import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { DEPARTMENTS } from '../utils/academics.js';

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ message: 'Server misconfiguration' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch (error) {
    const reason = error.name === 'TokenExpiredError'
      ? 'TokenExpiredError'
      : error.name === 'JsonWebTokenError'
        ? 'JsonWebTokenError'
        : error.name || 'UnknownJWTError';
    console.error(`JWT verification failed (${reason}):`, error.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  try {
    const user = await User.findById(decoded.userId)
      .select('+name +department +class +semester +role +idCardFileId');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied for this role' });
    }
    return next();
  };
}

export function requireApprovedStudent(req, res, next) {
  if (req.user?.role !== 'student' || req.user.accountStatus !== 'approved') {
    return res.status(403).json({
      message: 'Only approved student accounts can mark attendance',
      accountStatus: req.user?.accountStatus || 'pending',
    });
  }
  return next();
}

export function requireDepartment(req, res, next) {
  const department = typeof req.user?.department === 'string'
    ? req.user.department.trim()
    : '';
  if (!DEPARTMENTS.includes(department)) {
    return res.status(403).json({ message: 'A valid department is required for this account' });
  }
  req.user.department = department;
  return next();
}

export function requireAdminDepartment(req, res, next) {
  if (req.user?.role === 'admin') {
    const department = typeof req.user.department === 'string' ? req.user.department.trim() : '';
    if (!DEPARTMENTS.includes(department)) {
      return res.status(403).json({ message: 'A valid department is required for this admin account' });
    }
    req.user.department = department;
  }
  return next();
}
