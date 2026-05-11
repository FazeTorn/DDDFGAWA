require('dotenv').config();
const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK
// Supports: FIREBASE_SERVICE_ACCOUNT env var (JSON string) OR serviceAccountKey.json file
let serviceAccount;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} else {
  serviceAccount = require(path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS || './serviceAccountKey.json'));
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const { startScheduler } = require('./scheduler');

const app = express();

// Middleware
// CORS - Allow all origins in production (or configure via ALLOWED_ORIGINS env var)
const corsOptions = {
  origin: function(origin, callback) {
    // Allow requests with no origin (mobile apps, curl, server-to-server)
    // Or if ALLOWED_ORIGINS is set to "*", allow all
    const allowedOrigins = process.env.ALLOWED_ORIGINS;
    
    if (!origin || allowedOrigins === '*') {
      return callback(null, true);
    }
    
    if (allowedOrigins) {
      const origins = allowedOrigins.split(',');
      if (origins.includes(origin)) {
        return callback(null, true);
      }
    }
    
    // Default allowed origins for development
    const defaultOrigins = [
      'http://localhost:5173',
      'http://localhost:3000', 
      'http://localhost:5000',
      'https://darkfortune.onrender.com',
      'https://darkfortune-e01c0.web.app'
    ];
    
    if (defaultOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    return callback(new Error('Not allowed by CORS'), false);
  }
};

app.use(cors(corsOptions));
app.use(express.json());

// Make db accessible to routes
app.set('db', db);

// Routes
const healthRoutes = require('./routes/health');
const adminRoutes = require('./routes/admin');
const giveawayRoutes = require('./routes/giveaway');
const systemRoutes = require('./routes/system');

app.use('/api/health', healthRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/giveaway', giveawayRoutes);
app.use('/api/system', systemRoutes);

// Serve React frontend static files (SPA)
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware (only for API routes)
app.use('/api/', (err, req, res, next) => {
  console.error('Dark encountered an error:', err.message);
  res.status(500).json({
    success: false,
    message: 'Dark ran into a problem. Please try again.'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\nDark's server is alive on port ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);

  // Start the auto-draw scheduler
  startScheduler(db);
});

module.exports = app;
