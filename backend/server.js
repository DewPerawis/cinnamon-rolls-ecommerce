const express = require('express');
const cors = require('cors');
require('./database/db'); // also loads .env, which the modules below read

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const searchRoutes = require('./routes/searchRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/detail', productRoutes);
app.use('/api', searchRoutes);

// The browser needs this key to load Google Maps. Empty means the page shows its fallback.
app.get('/api/maps-key', (req, res) => {
  res.json({ apiKey: process.env.GOOGLE_MAPS_API_KEY || '' });
});

app.get('/api/markers', (req, res) => {
  res.json([{ lat: 13.7563, lng: 100.5018, title: 'Bangkok' }]);
});

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// Express 5 forwards rejected async handlers here.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'A selected option does not exist' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(`${req.method} ${req.path} failed:`, err);
  res.status(status).json({ message: status >= 500 ? 'Internal server error' : err.message });
});

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 5000;
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
