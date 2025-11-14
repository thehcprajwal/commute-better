const express = require('express');
const cors = require('cors');

// Import API handlers (Vercel serverless functions adapted for Express)
const subscribeHandler = require('./api/subscribe');
const unsubscribeHandler = require('./api/unsubscribe');
const healthHandler = require('./api/health');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.post('/api/subscribe', async (req, res) => {
  try {
    const result = await subscribeHandler.default(req, res);
    // If handler doesn't send response, send success
    if (!res.headersSent) {
      res.json({ success: true, message: 'Subscription successful' });
    }
  } catch (error) {
    console.error('Subscribe error:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
});

app.post('/api/unsubscribe', async (req, res) => {
  try {
    const result = await unsubscribeHandler.default(req, res);
    // If handler doesn't send response, send success
    if (!res.headersSent) {
      res.json({ success: true, message: 'Unsubscription successful' });
    }
  } catch (error) {
    console.error('Unsubscribe error:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
});

app.get('/api/health', async (req, res) => {
  try {
    const result = await healthHandler.default(req, res);
    // If handler doesn't send response, send success
    if (!res.headersSent) {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    }
  } catch (error) {
    console.error('Health check error:', error);
    if (!res.headersSent) {
      res.status(500).json({ status: 'unhealthy', error: error.message });
    }
  }
});

// Handle OPTIONS requests for CORS
app.options('/api/*', cors());

// Health check endpoint for load balancers
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'commute-better-backend' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Not Found', message: 'The requested endpoint does not exist' });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Commute Better Backend server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API endpoints:`);
  console.log(`   POST http://localhost:${PORT}/api/subscribe`);
  console.log(`   POST http://localhost:${PORT}/api/unsubscribe`);
  console.log(`   GET  http://localhost:${PORT}/api/health`);
});

module.exports = app;
