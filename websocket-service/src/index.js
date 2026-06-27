const WebSocket = require('ws');
const http = require('http');
const express = require('express');
const url = require('url');
const jwt = require('jsonwebtoken');
const amqp = require('amqplib');

const app = express();
app.get('/health', (req, res) => res.status(200).send('OK'));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });

const jwtSecret = process.env.JWT_SECRET || 'secret';
const activeConnections = new Map();

function authenticateAndGetUserId(request) {
  const parsedUrl = url.parse(request.url, true);
  const token = parsedUrl.query.token;

  if (!token) return null;

  try {
    const decoded = jwt.verify(token, jwtSecret);
    return decoded.userId.toString();
  } catch (err) {
    return null;
  }
}

wss.on('connection', (socket, request) => {
  const userId = authenticateAndGetUserId(request);
  if (!userId) {
    socket.close(1008, 'Unauthorized');
    return;
  }

  activeConnections.set(userId, socket);

  socket.on('close', () => {
    activeConnections.delete(userId);
  });
});

async function startRabbitMQConsumer() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672');
    const channel = await connection.createChannel();
    await channel.assertQueue('notifications_queue', { durable: true });

    console.log('Connected to RabbitMQ in WebSocket Service');

    channel.consume('notifications_queue', (msg) => {
      if (msg !== null) {
        try {
          const payload = JSON.parse(msg.content.toString());
          const { userId, notification } = payload;
          
          if (userId) {
            const socket = activeConnections.get(userId.toString());
            if (socket && socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify(notification));
            }
          }
          channel.ack(msg);
        } catch (err) {
          console.error('Error processing message:', err);
          channel.nack(msg);
        }
      }
    });
  } catch (error) {
    console.error('Failed to start RabbitMQ consumer:', error);
    process.exit(1);
  }
}

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`WebSocket service listening on port ${PORT}`);
  startRabbitMQConsumer();
});
