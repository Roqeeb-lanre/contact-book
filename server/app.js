const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const contactRoutes = require('./routes/contactRoutes');
const { notFoundRoute, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Allow the React app to call this API.
// CLIENT_URL can be a comma-separated list, e.g. "http://localhost:5173,https://my-app.vercel.app"
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Health check
app.get('/', (req, res) => res.json({ message: 'Contactly API is running' }));

app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);

app.use(notFoundRoute);
app.use(errorHandler);

module.exports = app;
