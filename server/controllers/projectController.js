/**
 * controllers/projectController.js
 * Handles all business logic for Project CRUD operations
 */

const Project = require('../models/Project');

/**
 * POST /projects
 * Create a new project
 */
const createProject = async (req, res, next) => {
  try {
    const { projectTitle, teamLeaders, assignedEmployee, projectStartDate, projectEndDate } = req.body;

    // teamLeaders can arrive as comma-separated string or array
    const leaders =
      typeof teamLeaders === 'string'
        ? teamLeaders.split(',').map((e) => e.trim()).filter(Boolean)
        : teamLeaders || [];

    // assignedEmployee can arrive as comma-separated string or array
    const employees =
      typeof assignedEmployee === 'string'
        ? assignedEmployee.split(',').map((e) => e.trim()).filter(Boolean)
        : assignedEmployee || [];

    const project = new Project({
      projectTitle,
      teamLeaders: leaders,
      assignedEmployee: employees,
      projectStartDate: projectStartDate || null,
      projectEndDate: projectEndDate || null,
    });

    await project.save();

    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /projects
 * Return all projects sorted by newest first
 */
const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json({ success: true, count: projects.length, data: projects });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /projects/:id
 * Return a single project by its MongoDB _id
 */
const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
};

module.exports = { createProject, getProjects, getProjectById };