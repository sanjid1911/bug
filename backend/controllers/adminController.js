/**
 * controllers/adminController.js
 * Admin-only operations:
 *   - List all users
 *   - Change user role
 *   - Edit user profile (name, email, password, image)
 */

const User = require('../models/User');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// ─── GET /admin/users ─────────────────────────────────────────────────────────
/**
 * Returns all users (passwords excluded by model's select:false).
 * Admin use only — for the user management dashboard.
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    next(err);
  }
};

// ─── PATCH /admin/users/:id/make-admin ───────────────────────────────────────
/**
 * Promotes a user to the admin role.
 * Admins cannot demote themselves (safeguard to prevent lockout).
 */
const makeAdmin = async (req, res, next) => {
  try {
    // Prevent admin from accidentally removing their own admin rights
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot change your own role.' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: 'admin' },
      { new: true }  // return updated document
    );

    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    res.json({
      success: true,
      message: `${user.name} has been promoted to admin.`,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};



// ─── PATCH /admin/users/:id/role ──────────────────────────────────────────────
/**
 * Change a user's role.
 * Body: { role: 'QA' | 'Developer' | 'Project Manager' | 'admin' }
 */
const changeRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const allowed = ['admin', 'user', 'QA', 'Developer', 'Project Manager'];
    if (!allowed.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot change your own role.' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: `${user.name}'s role updated to ${role}.`, user: sanitizeUser(user) });
  } catch (err) { next(err); }
};

// ─── Helper: remove sensitive fields from user object ────────────────────────
const sanitizeUser = (user) => ({
  id:           user._id,
  userId:       user.userId,
  name:         user.name,
  email:        user.email,
  role:         user.role,
  profileImage: user.profileImage || '',
  createdAt:    user.createdAt,
});

// ─── PATCH /admin/users/:id/profile ──────────────────────────────────────────
/**
 * Update user profile fields: name, email, password, profileImage
 */
const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const { name, email, password } = req.body;

    if (name !== undefined && name.trim()) user.name = name.trim();
    if (email !== undefined && email.trim()) user.email = email.trim().toLowerCase();
    if (password && password.length >= 6) user.password = password;

    // Handle profile image upload
    if (req.file) {
      // Delete old image if exists
      if (user.profileImage) {
        const oldPath = path.join(__dirname, '../../', user.profileImage);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      user.profileImage = 'uploads/' + req.file.filename;
    }

    await user.save();
    res.json({ success: true, message: 'User profile updated.', user: sanitizeUser(user) });
  } catch (err) { next(err); }
};

module.exports = { getAllUsers, makeAdmin, changeRole, updateUserProfile };