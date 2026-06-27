const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();

const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://auth-service:3001';
const notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3002';
const jwtSecret = process.env.JWT_SECRET || 'secret';

app.use('/auth', createProxyMiddleware({
  target: authServiceUrl,
  changeOrigin: true,
}));

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.headers['x-user-id'] = decoded.userId.toString();
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: invalid token' });
  }
};

app.use('/notifications', authenticate, createProxyMiddleware({
  target: notificationServiceUrl,
  changeOrigin: true,
  onProxyReq: (proxyReq, req, res) => {
    if (req.headers['x-user-id']) {
      proxyReq.setHeader('x-user-id', req.headers['x-user-id']);
    }
  }
}));

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API Gateway listening on port ${PORT}`);
});
