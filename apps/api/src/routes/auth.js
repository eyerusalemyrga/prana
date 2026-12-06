import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
    const user = await User.findOne({ email }).select('+passwordHash').populate('roleId', 'name permissions status');
    if (!user || user.accountStatus !== 'ACTIVATED' || user.roleId?.status !== 'ACTIVE' || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    user.lastLoginAt = new Date();
    await user.save();
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '15m' });
    res.json({ token, tokenType: 'Bearer', user: { id: user.id, fullName: user.fullName, email: user.email, role: user.roleId.name, permissions: user.roleId.permissions, mustChangePassword: user.mustChangePassword } });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: { id: req.user.id, fullName: req.user.fullName, email: req.user.email, role: req.user.roleId.name, permissions: req.user.roleId.permissions, mustChangePassword: req.user.mustChangePassword } });
});

export default router;
