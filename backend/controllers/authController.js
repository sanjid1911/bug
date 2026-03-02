/**
 * controllers/authController.js
 * Handles user registration and login
 * Returns JWT tokens on successful login
 */

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ─── Helper: generate signed JWT ─────────────────────────────────────────────
/**
 * Signs a JWT containing the user's id and role.
 * Expiry is read from .env (e.g. "1d", "7d", "2h").
 * The role inside the token is used as a quick check;
 * middleware re-fetches from DB to catch real-time changes.
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id:   user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
};

// ─── GET /auth/users/count ────────────────────────────────────────────────────
const getUserCount = async (req, res, next) => {
  try {
    const count = await User.countDocuments();
    res.json({ success: true, count });
  } catch (err) { next(err); }
};

// ─── POST /auth/register ──────────────────────────────────────────────────────
/**
 * Register a new user account.
 *
 * Rules:
 *  - Email must be unique (MongoDB unique index will enforce this)
 *  - Password is hashed by the User model pre-save hook (not here)
 *  - First registered user automatically becomes admin (convenient for initial setup)
 *  - Default role = "user" for all subsequent registrations
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Basic input validation
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    // Check for existing email (friendly message before MongoDB throws duplicate key error)
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    // Validate role
    const allowedRoles = ['admin', 'user', 'QA', 'Developer', 'Project Manager'];
    const assignedRole = allowedRoles.includes(role) ? role : 'user';

    // Create user — password is hashed in the pre-save hook on the model
    const user = await User.create({ name, email, password, role: assignedRole });

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      user: {
        id:     user._id,
        userId: user.userId,
        name:   user.name,
        email:  user.email,
        role:   user.role,
      },
    });
  } catch (err) {
    // MongoDB duplicate key error code
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }
    next(err);
  }
};

// ─── POST /auth/login ─────────────────────────────────────────────────────────
/**
 * Authenticate a user and return a JWT.
 *
 * Security notes:
 *  - We use a generic error message ("Invalid credentials") to prevent
 *    email enumeration attacks (don't reveal whether email exists)
 *  - Password field uses select:false on the model, so we explicitly
 *    re-select it here with .select('+password')
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    // Fetch user and explicitly include password (select:false normally hides it)
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    // Generic message prevents email enumeration
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Use bcrypt to compare submitted password against stored hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Issue JWT
    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id:           user._id,
        userId:       user.userId,
        name:         user.name,
        email:        user.email,
        role:         user.role,
        profileImage: user.profileImage || '',
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /auth/me ─────────────────────────────────────────────────────────────
/**
 * Returns the currently authenticated user's profile.
 * Useful for frontend to validate a stored token is still valid.
 */
const getMe = async (req, res) => {
  res.json({
    success: true,
    user: {
      id:           req.user._id,
      userId:       req.user.userId,
      name:         req.user.name,
      email:        req.user.email,
      role:         req.user.role,
      profileImage: req.user.profileImage || '',
    },
  });
};

// ─── GET /auth/users/list ─────────────────────────────────────────────────────
/**
 * Returns all users (name + role only) for assignment dropdowns.
 * Available to any authenticated user.
 */
const getUserList = async (req, res, next) => {
  try {
    const users = await User.find({}, 'name role email').sort({ name: 1 }).lean();
    res.json({ success: true, data: users });
  } catch (err) { next(err); }
};

module.exports = { register, login, getMe, getUserCount, getUserList };