const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const contactRoutes = require('./routes/contactRoutes');
const insightsRoutes = require('./routes/insightsRoutes');
const { notFoundRoute, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Allow the React app to call this API.
// CLIENT_URL can be a comma-separated list, e.g. "http://localhost:5173,https://my-app.vercel.app"
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
// 2 MB lets a contact photo or a large contacts import through; anything bigger is refused
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/', (req, res) => res.json({ message: 'Contactly API is running' }));

app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api', insightsRoutes); // /api/insights and /api/reminders

app.use(notFoundRoute);
app.use(errorHandler);

module.exports = app;
