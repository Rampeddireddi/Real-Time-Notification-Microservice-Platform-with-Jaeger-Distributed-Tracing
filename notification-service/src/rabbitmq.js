const amqp = require('amqplib');

let channel = null;
let connection = null;

async function connectQueue() {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('notifications_queue', { durable: true });
    console.log('Connected to RabbitMQ');
  } catch (error) {
    console.error('Failed to connect to RabbitMQ:', error);
    throw error;
  }
}

async function publishNotification(userId, notification) {
  if (!channel) {
    throw new Error('RabbitMQ channel not initialized');
  }

  const payload = {
    userId,
    notification,
  };

  channel.sendToQueue(
    'notifications_queue',
    Buffer.from(JSON.stringify(payload)),
    { persistent: true }
  );
}

module.exports = {
  connectQueue,
  publishNotification,
};
