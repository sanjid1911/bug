/**
 * middleware/authMiddleware.js
 * Middleware for JWT auth, role authorization, restriction, and granular permissions
 *
 *  1. authenticateToken    → verify JWT, attach req.user (always fresh from DB)
 *  2. authorizeRoles       → check req.user.role is in allowed list

 */

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ─── 1. authenticateToken ─────────────────────────────────────────────────────
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    const token   = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Always fetch fresh from DB so restriction/permission changes are instant
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists.' });

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return res.status(401).json({ success: false, message: 'Token expired. Please log in again.' });
    if (err.name === 'JsonWebTokenError')  return res.status(403).json({ success: false, message: 'Invalid token.' });
    next(err);
  }
};

// ─── 2. authorizeRoles ────────────────────────────────────────────────────────
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: `Access denied. Required: [${allowedRoles.join(', ')}]. Your role: ${req.user.role}` });
    }
    next();
  };
};

module.exports = { authenticateToken, authorizeRoles };