/**
 * server.js
 * Entry point — loads env, connects MongoDB, mounts all routes
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const authRoutes      = require('./routes/authRoutes');
const projectRoutes   = require('./routes/projectRoutes');
const adminRoutes     = require('./routes/adminRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const IS_PROD   = process.env.NODE_ENV === 'production';
const PORT      = process.env.PORT || 5000;
const MONGO_URI = IS_PROD
  ? (process.env.PROD_MONGO_URI || 'mongodb://localhost:27017/qa_bug_tracker')
  : (process.env.DEV_MONGO_URI  || 'mongodb://localhost:27017/qa_bug_tracker');
const BASE_URL  = IS_PROD
  ? (process.env.PROD_BASE_URL || 'http://localhost:5000')
  : (process.env.DEV_BASE_URL  || 'http://localhost:5173');

console.log(`▶ Mode      : ${IS_PROD ? 'production' : 'development'}`);
console.log(`▶ DB        : ${MONGO_URI}`);
console.log(`▶ CORS origin: ${BASE_URL}`);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: IS_PROD ? BASE_URL : [BASE_URL, 'http://localhost:5000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded screenshots statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve the frontend SPA
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// ── API Routes ────────────────────────────────────────────────────────────────
app.use('/auth',      authRoutes);
app.use('/projects',  projectRoutes);
app.use('/admin',     adminRoutes);
app.use('/dashboard', dashboardRoutes);

// ── SPA Catch-all ─────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// ── Start ─────────────────────────────────────────────────────────────────────
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => console.log('🚀 Server → http://localhost:' + PORT));
  })
  .catch(err => { console.error('❌ MongoDB error:', err.message); process.exit(1); });