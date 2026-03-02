/**
 * models/Project.js
 * Mongoose schema & model for Projects
 * Includes auto-increment logic for projectId
 */

const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    // Auto-incremented integer ID (user-friendly display ID)
    projectId: {
      type: Number,
      unique: true,
    },

    projectTitle: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
    },

    // Team leaders assigned to this project (user names from registered users)
    teamLeaders: {
      type: [String],
      default: [],
    },

    // Employees assigned to this project (user names from registered users)
    assignedEmployee: {
      type: [String],
      default: [],
    },

    projectStartDate: {
      type: Date,
    },

    projectEndDate: {
      type: Date,
    },

    // Project status: auto-set to 'Completed' when all bugs are Closed
    status: {
      type: String,
      enum: ['Active', 'Completed'],
      default: 'Active',
    },
  },
  {
    // Automatically adds createdAt and updatedAt timestamps
    timestamps: true,
  }
);

/**
 * Pre-save hook: auto-increment projectId
 * Finds the highest existing projectId and adds 1
 */
ProjectSchema.pre('save', async function (next) {
  if (this.isNew) {
    const lastProject = await this.constructor.findOne({}, {}, { sort: { projectId: -1 } });
    this.projectId = lastProject ? lastProject.projectId + 1 : 1;
  }
  next();
});

module.exports = mongoose.model('Project', ProjectSchema);