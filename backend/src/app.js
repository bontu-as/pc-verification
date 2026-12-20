'use strict';

const express = require('express');
const cors = require('cors');
const { getEnv } = require('./config/env');
const { checkDatabaseConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const env = getEnv();
  const app = express();

  app.use(
    cors({
      origin: function (origin, callback) {
        // Allow non-browser clients (Postman, curl) and configured frontend origins
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', async (req, res, next) => {
    try {
      const dbStatus = await checkDatabaseConnection();
      return res.status(200).json({
        success: true,
        service: 'Jimma University Digital PC Verification Shared Backend',
        database: dbStatus
      });
    } catch (err) {
      return next(err);
    }
  });

  // Shared Authentication Routes (Officer Login now; Admin Login later)
  app.use('/api/auth', authRoutes);

  // 404 fallback
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found.'
    });
  });

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
