/**
 * controllers/versionController.js
 * CRUD for project versions
 */

const Version = require('../models/Version');
const Project = require('../models/Project');

// POST /projects/:id/versions — create a new version
const createVersion = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const { versionName, description } = req.body;
    if (!versionName) return res.status(400).json({ success: false, message: 'Version name is required' });

    const version = new Version({
      project: project._id,
      versionName,
      description: description || '',
    });
    await version.save();
    res.status(201).json({ success: true, data: version });
  } catch (err) { next(err); }
};

// GET /projects/:id/versions — list all versions for a project
const getVersions = async (req, res, next) => {
  try {
    const versions = await Version.find({ project: req.params.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: versions });
  } catch (err) { next(err); }
};

// PATCH /projects/:id/versions/:versionId — update a version
const updateVersion = async (req, res, next) => {
  try {
    const { versionName, description, status } = req.body;
    const update = {};
    if (versionName !== undefined) update.versionName = versionName;
    if (description !== undefined) update.description = description;
    if (status !== undefined) update.status = status;

    const version = await Version.findOneAndUpdate(
      { _id: req.params.versionId, project: req.params.id },
      update,
      { new: true }
    );
    if (!version) return res.status(404).json({ success: false, message: 'Version not found' });
    res.json({ success: true, data: version });
  } catch (err) { next(err); }
};

// DELETE /projects/:id/versions/:versionId
const deleteVersion = async (req, res, next) => {
  try {
    const version = await Version.findOneAndDelete({ _id: req.params.versionId, project: req.params.id });
    if (!version) return res.status(404).json({ success: false, message: 'Version not found' });
    res.json({ success: true, message: 'Version deleted.' });
  } catch (err) { next(err); }
};

module.exports = { createVersion, getVersions, updateVersion, deleteVersion };
