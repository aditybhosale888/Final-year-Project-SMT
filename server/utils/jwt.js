import jwt from 'jsonwebtoken';

export function signToken(userId, claims = {}) {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ userId, ...claims }, secret, { expiresIn });
}
