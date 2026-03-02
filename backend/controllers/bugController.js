/**
 * controllers/bugController.js
 * Full CRUD — supports multiple screenshots per bug (resources array)
 */

const Bug     = require('../models/Bug');
const Project = require('../models/Project');
const Version = require('../models/Version');
const fs      = require('fs');
const path    = require('path');

// Helper: delete files from disk
function deleteFiles(paths = []) {
  paths.forEach(p => {
    if (!p) return;
    const full = path.join(__dirname, '../../', p);
    if (fs.existsSync(full)) fs.unlinkSync(full);
  });
}

// ─── POST /projects/:id/bugs ──────────────────────────────────────────────────
const createBug = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const { title, description, section, status, assignedTo, priority, severity, comment, version } = req.body;

    // req.files is array from multer.array('resources', 10)
    const resources = (req.files || []).map(f => 'uploads/' + f.filename);

    const bug = new Bug({
      project: project._id,
      title, description, section, status, assignedTo, priority,
      severity: severity || 'MEDIUM',
      version: version || null,
      comment: comment || '',
      resources,
    });

    // Set initial timestamp if status is already In Progress
    if (status === 'In Progress') bug.inProgressAt = new Date();

    await bug.save();
    res.status(201).json({ success: true, data: bug });
  } catch (err) { next(err); }
};

// ─── GET /projects/:id/bugs ───────────────────────────────────────────────────
const getBugs = async (req, res, next) => {
  try {
    const { status, priority, section, assignedTo, search, version } = req.query;
    const query = { project: req.params.id };

    if (status)     query.status     = status;
    if (priority)   query.priority   = priority;
    if (section)    query.section    = new RegExp(section, 'i');
    if (assignedTo) query.assignedTo = new RegExp(assignedTo, 'i');
    if (version)    query.version    = version;
    if (search) {
      query.$or = [
        { title:       { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const bugs = await Bug.find(query).sort({ createdAt: -1 });
    res.json({ success: true, total: bugs.length, data: bugs });
  } catch (err) { next(err); }
};

// ─── PATCH /projects/:id/bugs/:bugId — full edit ──────────────────────────────
const updateBug = async (req, res, next) => {
  try {
    const bug = await Bug.findOne({ _id: req.params.bugId, project: req.params.id });
    if (!bug) return res.status(404).json({ success: false, message: 'Bug not found' });

    const { title, description, section, status, assignedTo, priority, severity, comment, removeImages, version } = req.body;

    if (title !== undefined)       bug.title       = title;
    if (description !== undefined) bug.description = description;
    if (section !== undefined)     bug.section     = section;
    if (status !== undefined)      {
      // Track status transition timestamps
      if (status === 'In Progress' && bug.status !== 'In Progress') bug.inProgressAt = new Date();
      if ((status === 'Fixed' || status === 'Closed') && bug.status !== 'Fixed' && bug.status !== 'Closed') bug.fixedAt = new Date();
      if (status === 'Re_Open') bug.reopenCount = (bug.reopenCount || 0) + 1;
      bug.status = status;
    }
    if (assignedTo !== undefined)  bug.assignedTo  = assignedTo;
    if (priority !== undefined)    bug.priority    = priority;
    if (severity !== undefined)    bug.severity    = severity;
    if (comment !== undefined)     bug.comment     = comment;
    if (version !== undefined)     bug.version     = version || null;

    // Remove specific images by path (sent as JSON array of paths to remove)
    if (removeImages) {
      let toRemove = [];
      try { toRemove = JSON.parse(removeImages); } catch {}
      deleteFiles(toRemove);
      bug.resources = bug.resources.filter(r => !toRemove.includes(r));
    }

    // Append newly uploaded files
    const newFiles = (req.files || []).map(f => 'uploads/' + f.filename);
    bug.resources  = [...(bug.resources || []), ...newFiles];

    await bug.save();

    // Auto-complete project if ALL bugs are now Closed
    await autoCompleteProject(req.params.id);
    // Auto-deactivate version if all its bugs are Closed
    if (bug.version) await autoDeactivateVersion(req.params.id, bug.version);

    res.json({ success: true, data: bug });
  } catch (err) { next(err); }
};

// ─── PATCH /projects/:id/bugs/:bugId/status — quick status change ─────────────
const updateBugStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Open', 'In Progress', 'Fixed', 'Closed', 'Re_Open'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const bug = await Bug.findOne({ _id: req.params.bugId, project: req.params.id });
    if (!bug) return res.status(404).json({ success: false, message: 'Bug not found' });

    // Track timestamps for resolution tracking
    if (status === 'In Progress' && bug.status !== 'In Progress') bug.inProgressAt = new Date();
    if ((status === 'Fixed' || status === 'Closed') && bug.status !== 'Fixed' && bug.status !== 'Closed') bug.fixedAt = new Date();
    if (status === 'Re_Open') bug.reopenCount = (bug.reopenCount || 0) + 1;

    bug.status = status;
    await bug.save();

    // Auto-complete project if ALL bugs are now Closed
    await autoCompleteProject(req.params.id);
    // Auto-deactivate version if all its bugs are Closed
    if (bug.version) await autoDeactivateVersion(req.params.id, bug.version);

    res.json({ success: true, data: bug });
  } catch (err) { next(err); }
};

// ─── PATCH /projects/:id/bugs/:bugId/priority — quick priority change ────────
const updateBugPriority = async (req, res, next) => {
  try {
    const { priority } = req.body;
    const allowed = ['High', 'Medium', 'Low'];
    if (!allowed.includes(priority)) {
      return res.status(400).json({ success: false, message: 'Invalid priority value.' });
    }
    const bug = await Bug.findOneAndUpdate(
      { _id: req.params.bugId, project: req.params.id },
      { priority },
      { new: true }
    );
    if (!bug) return res.status(404).json({ success: false, message: 'Bug not found' });
    res.json({ success: true, data: bug });
  } catch (err) { next(err); }
};

// ─── DELETE /projects/:id/bugs/:bugId ────────────────────────────────────────
const deleteBug = async (req, res, next) => {
  try {
    const bug = await Bug.findOne({ _id: req.params.bugId, project: req.params.id });
    if (!bug) return res.status(404).json({ success: false, message: 'Bug not found' });
    deleteFiles(bug.resources || []);
    await bug.deleteOne();
    res.json({ success: true, message: 'Bug deleted.' });
  } catch (err) { next(err); }
};

/**
 * Auto-complete project: if every bug in the project has status 'Closed',
 * set the project status to 'Completed'. Otherwise revert to 'Active'.
 */
async function autoCompleteProject(projectId) {
  const totalBugs  = await Bug.countDocuments({ project: projectId });
  if (totalBugs === 0) return; // no bugs → stay Active
  const nonClosed  = await Bug.countDocuments({ project: projectId, status: { $ne: 'Closed' } });
  const newStatus  = nonClosed === 0 ? 'Completed' : 'Active';
  await Project.findByIdAndUpdate(projectId, { status: newStatus });
}

/**
 * Auto-deactivate version: if every bug linked to this version has status 'Closed',
 * set the version status to 'Archived'. Otherwise ensure it's 'Active'.
 */
async function autoDeactivateVersion(projectId, versionId) {
  if (!versionId) return;
  const totalBugs = await Bug.countDocuments({ project: projectId, version: versionId });
  if (totalBugs === 0) return;
  const nonClosed = await Bug.countDocuments({ project: projectId, version: versionId, status: { $ne: 'Closed' } });
  const newStatus = nonClosed === 0 ? 'Archived' : 'Active';
  await Version.findByIdAndUpdate(versionId, { status: newStatus });
}

// ─── GET /projects/:id/bugs/sections — distinct sections for this project ────
const getSections = async (req, res, next) => {
  try {
    const sections = await Bug.distinct('section', { project: req.params.id, section: { $ne: '' } });
    res.json({ success: true, data: sections.sort() });
  } catch (err) { next(err); }
};

module.exports = { createBug, getBugs, updateBug, updateBugStatus, updateBugPriority, deleteBug, getSections };