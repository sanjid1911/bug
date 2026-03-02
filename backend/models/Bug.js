/**
 * models/Bug.js
 * Mongoose schema & model for Bugs
 * Each bug is linked to a Project via ObjectId reference
 */

const mongoose = require('mongoose');

const BugSchema = new mongoose.Schema(
  {
    // Auto-incremented per project (1, 2, 3 … per project)
    bugId: {
      type: Number,
    },

    // Reference to the parent Project document
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },

    title: {
      type: String,
      required: [true, 'Bug title is required'],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: '',
    },

    // UI section where bug was found (e.g. Login, Dashboard)
    section: {
      type: String,
      trim: true,
      default: '',
    },

    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Fixed', 'Closed', 'Re_Open'],
      default: 'Open',
    },

    assignedTo: {
      type: String,
      trim: true,
      default: '',
    },

    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },

    severity: {
      type: String,
      enum: ['HIGH', 'MEDIUM', 'LOW'],
      default: 'MEDIUM',
    },

    // Version reference (optional — links bug to a project version)
    version: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Version',
      default: null,
    },

    // Timestamps for resolution tracking
    inProgressAt: { type: Date, default: null },
    fixedAt:      { type: Date, default: null },
    reopenCount:  { type: Number, default: 0 },

    // Array of file paths for multiple screenshots/videos
    resources: {
      type:    [String],
      default: [],
    },

    // Optional comment / notes field
    comment: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Indexes for fast filtering ───────────────────────────────────────────────
BugSchema.index({ project: 1 });
BugSchema.index({ status: 1 });
BugSchema.index({ priority: 1 });
BugSchema.index({ assignedTo: 1 });
BugSchema.index({ section: 1 });

// Text index allows MongoDB full-text search on title + description
BugSchema.index({ title: 'text', description: 'text' });

/**
 * Pre-save hook: auto-increment bugId per project
 * Each project has its own sequence starting at 1
 */
BugSchema.pre('save', async function (next) {
  if (this.isNew) {
    const lastBug = await this.constructor.findOne(
      { project: this.project },
      {},
      { sort: { bugId: -1 } }
    );
    this.bugId = lastBug ? lastBug.bugId + 1 : 1;
  }
  next();
});

module.exports = mongoose.model('Bug', BugSchema);