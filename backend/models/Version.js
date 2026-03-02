/**
 * models/Version.js
 * Mongoose schema & model for Project Versions
 * Each version belongs to a Project
 */

const mongoose = require('mongoose');

const VersionSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },

    versionName: {
      type: String,
      required: [true, 'Version name is required'],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: '',
    },

    status: {
      type: String,
      enum: ['Active', 'Released', 'Archived'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast lookup by project
VersionSchema.index({ project: 1 });

module.exports = mongoose.model('Version', VersionSchema);
