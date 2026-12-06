import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export async function requireAuth(req, res, next) {
  try {
    const [scheme, token] = (req.get('authorization') || '').split(' ');
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Authentication required' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).populate('roleId', 'name permissions status');
    if (!user || user.accountStatus !== 'ACTIVATED' || user.roleId?.status !== 'ACTIVE') return res.status(401).json({ message: 'Authentication required' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Authentication required' });
  }
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user?.roleId?.permissions?.includes(permission)) return res.status(403).json({ message: 'Permission denied' });
    next();
  };
}
