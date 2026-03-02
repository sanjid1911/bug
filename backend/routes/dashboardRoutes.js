/**
 * routes/dashboardRoutes.js
 * Dashboard API — authenticated users only
 */
const express = require('express');
const router  = express.Router();

const { getDashboardStats, getNotifications } = require('../controllers/dashboardController');
const { authenticateToken }  = require('../middleware/authMiddleware');

router.get('/stats', authenticateToken, getDashboardStats);
router.get('/notifications', authenticateToken, getNotifications);

module.exports = router;
