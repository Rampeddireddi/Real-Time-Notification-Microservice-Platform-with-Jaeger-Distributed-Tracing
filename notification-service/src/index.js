const express = require('express');
const routes = require('./routes');
const db = require('./db');
const rabbitmq = require('./rabbitmq');

const app = express();
app.use(express.json());

app.use('/notifications', routes);

app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.status(200).send('OK');
  } catch (err) {
    res.status(500).send('Database unavailable');
  }
});

const PORT = process.env.PORT || 3002;
if (process.env.NODE_ENV !== 'test') {
  rabbitmq.connectQueue().then(() => {
    app.listen(PORT, () => {
      console.log(`Notification service listening on port ${PORT}`);
    });
  }).catch(err => {
    console.error('Failed to start Notification Service:', err);
    process.exit(1);
  });
}

module.exports = app;
