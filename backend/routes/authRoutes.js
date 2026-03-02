/**
 * routes/authRoutes.js
 * Public auth endpoints (no token required for register/login)
 * GET /auth/me requires a valid token
 */

const express = require('express');
const router  = express.Router();

const { register, login, getMe, getUserCount, getUserList } = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

// POST /auth/register  → admin/QA: create new user account
router.post('/register', authenticateToken, authorizeRoles('admin', 'QA'), register);

// POST /auth/login     → authenticate and receive JWT
router.post('/login', login);

// GET  /auth/me        → verify token + return current user profile
router.get('/me', authenticateToken, getMe);

// GET  /auth/users/count → total registered users (any authenticated user)
router.get('/users/count', authenticateToken, getUserCount);

// GET  /auth/users/list → all users (name + role) for dropdowns
router.get('/users/list', authenticateToken, getUserList);

module.exports = router;