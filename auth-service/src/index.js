const express = require('express');
const routes = require('./routes');
const db = require('./db');

const app = express();
app.use(express.json());

app.use('/auth', routes);

app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.status(200).send('OK');
  } catch (err) {
    res.status(500).send('Database unavailable');
  }
});

const PORT = process.env.PORT || 3001;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Auth service listening on port ${PORT}`);
  });
}

module.exports = app;
