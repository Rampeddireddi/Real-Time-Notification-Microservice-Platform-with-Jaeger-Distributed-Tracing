const express = require('express');
const db = require('./db');
const rabbitmq = require('./rabbitmq');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    // The X-User-Id header is injected by the API Gateway
    const userId = req.headers['x-user-id'];
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized: missing user ID' });
    }

    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const result = await db.query(
      'INSERT INTO notifications (user_id, message) VALUES ($1, $2) RETURNING id, user_id, message, is_read, created_at',
      [userId, message]
    );

    const notificationRow = result.rows[0];

    const notification = {
      id: notificationRow.id,
      message: notificationRow.message,
      createdAt: notificationRow.created_at.toISOString(),
    };

    // Publish to RabbitMQ
    await rabbitmq.publishNotification(userId, notification);

    res.status(201).json({
      id: notificationRow.id,
      userId: notificationRow.user_id,
      message: notificationRow.message,
      isRead: notificationRow.is_read
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized: missing user ID' });
    }

    const result = await db.query(
      'SELECT id, message, is_read, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    const notifications = result.rows.map(row => ({
      id: row.id,
      message: row.message,
      isRead: row.is_read,
      createdAt: row.created_at.toISOString()
    }));

    res.status(200).json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
