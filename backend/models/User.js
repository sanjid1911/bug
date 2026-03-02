/**
 * models/User.js
 * User schema with Role-Based Access Control (RBAC) support
 *
 * Roles:
 *   admin           → full access
 *   QA              → create bugs
 *   Developer       → change bug status
 *   Project Manager → create projects, change bug priority
 *   user            → read-only
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    // Auto-incremented user-friendly display ID
    userId: {
      type:   Number,
      unique: true,
    },

    name: {
      type:     String,
      required: [true, 'Name is required'],
      trim:     true,
    },

    email: {
      type:      String,
      required:  [true, 'Email is required'],
      unique:    true,
      lowercase: true,   // normalize to lowercase before saving
      trim:      true,
    },

    // Never store plain-text password — hashed in pre-save hook below
    password: {
      type:     String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select:   false, // SECURITY: exclude password from query results by default
    },

    role: {
      type:    String,
      enum:    ['admin', 'user', 'QA', 'Developer', 'Project Manager'],
      default: 'user',
    },

    profileImage: {
      type: String,
      default: '',
    },

  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
UserSchema.index({ email: 1 }, { unique: true });

// ─── Auto-increment userId ────────────────────────────────────────────────────
UserSchema.pre('save', async function (next) {
  // Only assign userId on first save
  if (this.isNew) {
    const last = await this.constructor.findOne({}, {}, { sort: { userId: -1 } });
    this.userId = last ? last.userId + 1 : 1;
  }
  next();
});

/**
 * Pre-save hook: Hash password with bcrypt before storing
 * Only runs when the password field is being modified (new user or password change)
 * Salt rounds = 12 (higher = slower hash = more secure, 10-12 is production standard)
 */
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

/**
 * Instance method: Compare a plain-text password with the stored hash
 * Usage: const isMatch = await user.comparePassword('plaintext')
 */
UserSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);