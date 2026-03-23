require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
 
const app = express();
 
// ── MIDDLEWARE ──────────────────────────────────────
app.use(cors());
app.use(express.json());
 
// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));
 
// ── ROUTES ──────────────────────────────────────────
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/events',    require('./routes/events'));
app.use('/api/attendees', require('./routes/attendees'));
 
// Catch-all: serve frontend for any non-API route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});
 
// ── DATABASE + START ────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });