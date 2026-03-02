/**
 * routes/projectRoutes.js — multer.array() for multi-image support
 */
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');

const { createProject, getProjects, getProjectById } = require('../controllers/projectController');
const { createBug, getBugs, updateBug, updateBugStatus, updateBugPriority, deleteBug, getSections } = require('../controllers/bugController');
const { createVersion, getVersions, updateVersion, deleteVersion } = require('../controllers/versionController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

// ── Multer: accept up to 10 images/videos per request ─────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, path.join(__dirname, '../uploads')); },
  filename:    (req, file, cb) => {
    cb(null, 'resource-' + Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname));
  },
});
const fileFilter = (req, file, cb) => {
  const imgOk = /jpeg|jpg|png|gif|webp/;
  const vidOk = /mp4|webm/;
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype;
  if ((imgOk.test(ext) && imgOk.test(mime)) || (vidOk.test(ext) && (mime.startsWith('video/') || vidOk.test(mime)))) {
    cb(null, true);
  } else {
    cb(new Error('Only image (JPG/PNG/GIF/WebP) and video (MP4/WebM) files are allowed'));
  }
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } });

// ── Project Routes ────────────────────────────────────────────────────────────
router.get('/',    authenticateToken, getProjects);
router.get('/:id', authenticateToken, getProjectById);
router.post('/',   authenticateToken, authorizeRoles('admin', 'Project Manager'), createProject);

// ── Bug Routes ────────────────────────────────────────────────────────────────
router.get('/:id/bugs',  authenticateToken, getBugs);
router.get('/:id/bugs/sections', authenticateToken, getSections);

// Create — QA and admin can create bugs
router.post('/:id/bugs',
  authenticateToken, authorizeRoles('QA', 'admin'),
  upload.array('resources', 10),
  createBug
);

// Full edit — admin and QA
router.patch('/:id/bugs/:bugId',
  authenticateToken, authorizeRoles('admin', 'QA'),
  upload.array('resources', 10),
  updateBug
);

// Quick status change — Developer, QA, and admin
router.patch('/:id/bugs/:bugId/status',
  authenticateToken, authorizeRoles('Developer', 'admin', 'QA'),
  updateBugStatus
);

// Quick priority change — Project Manager, QA, and admin
router.patch('/:id/bugs/:bugId/priority',
  authenticateToken, authorizeRoles('Project Manager', 'admin', 'QA'),
  updateBugPriority
);

// Delete — admin and QA
router.delete('/:id/bugs/:bugId',
  authenticateToken, authorizeRoles('admin', 'QA'),
  deleteBug
);

// ── Version Routes ────────────────────────────────────────────────────────────
router.get('/:id/versions',  authenticateToken, getVersions);
router.post('/:id/versions', authenticateToken, authorizeRoles('admin', 'QA', 'Project Manager'), createVersion);
router.patch('/:id/versions/:versionId', authenticateToken, authorizeRoles('admin', 'QA', 'Project Manager'), updateVersion);
router.delete('/:id/versions/:versionId', authenticateToken, authorizeRoles('admin', 'QA'), deleteVersion);

module.exports = router;