const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const statsRoutes = require('./routes/statsRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// app.js only builds the Express app (no listen, no DB connect).
// That separation lets tests import the app without starting a real server.
const app = express();

// Behind a proxy (Render, Railway...) this makes req.ip the real client IP, which rate limiting needs
if (env.nodeEnv === 'production') app.set('trust proxy', 1);

app.use(helmet()); // sensible security headers
app.use(cors({ origin: env.clientUrls }));
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, reject huge payloads
if (env.nodeEnv !== 'test') app.use(morgan('dev')); // request logging

// Slow down password-guessing: max 50 auth requests per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts, please try again later' },
  skip: () => env.nodeEnv === 'test',
});

app.get('/api/health', (_req, res) => {
  res.json({ success: true, status: 'ok', uptime: process.uptime() });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/stats', statsRoutes);

// Order matters: these two must come last
app.use(notFound);
app.use(errorHandler);

module.exports = app;
