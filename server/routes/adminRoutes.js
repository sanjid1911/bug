/**
 * routes/adminRoutes.js
 * All routes here are protected:
 *   authenticateToken  → must be logged in
 *   authorizeRoles('admin') → must have admin role
 *
 * Normal users hitting these routes receive 403 Forbidden.
 */

const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');

const {
  getAllUsers,
  makeAdmin,
  changeRole,
  updateUserProfile,
} = require('../controllers/adminController');

const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

// Multer for profile image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, path.join(__dirname, '../uploads')); },
  filename:    (req, file, cb) => {
    cb(null, 'profile-' + Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname));
  },
});
const fileFilter = (req, file, cb) => {
  const ok = /jpeg|jpg|png|gif|webp/;
  (ok.test(path.extname(file.originalname).toLowerCase()) && ok.test(file.mimetype))
    ? cb(null, true) : cb(new Error('Only image files are allowed'));
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// Apply auth + admin/QA role check to ALL routes in this file
router.use(authenticateToken, authorizeRoles('admin', 'QA'));

// GET  /admin/users                         → list all users
router.get('/users', getAllUsers);

// PATCH /admin/users/:id/make-admin         → promote user to admin
router.patch('/users/:id/make-admin', makeAdmin);

// PATCH /admin/users/:id/role               → change user role
router.patch('/users/:id/role', changeRole);

// PATCH /admin/users/:id/profile            → update user profile (name/email/password/image)
router.patch('/users/:id/profile', upload.single('profileImage'), updateUserProfile);

module.exports = router;