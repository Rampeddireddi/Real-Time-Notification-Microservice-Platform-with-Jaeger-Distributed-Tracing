const request = require('supertest');
const app = require('../src/index');
const db = require('../src/db');
const rabbitmq = require('../src/rabbitmq');

jest.mock('../src/db');
jest.mock('../src/rabbitmq');

describe('Notification Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /notifications', () => {
    it('should create a notification successfully', async () => {
      const mockDate = new Date();
      db.query.mockResolvedValue({
        rows: [{
          id: 1,
          user_id: 123,
          message: 'Hello World',
          is_read: false,
          created_at: mockDate
        }]
      });

      rabbitmq.publishNotification.mockResolvedValue();

      const res = await request(app)
        .post('/notifications')
        .set('x-user-id', '123')
        .send({ message: 'Hello World' });

      expect(res.statusCode).toEqual(201);
      expect(res.body.id).toEqual(1);
      expect(res.body.userId).toEqual(123);
      expect(res.body.message).toEqual('Hello World');
      expect(res.body.isRead).toEqual(false);
      expect(rabbitmq.publishNotification).toHaveBeenCalledWith('123', {
        id: 1,
        message: 'Hello World',
        createdAt: mockDate.toISOString()
      });
    });

    it('should return 401 if missing user ID', async () => {
      const res = await request(app)
        .post('/notifications')
        .send({ message: 'Hello World' });

      expect(res.statusCode).toEqual(401);
    });

    it('should return 400 if missing message', async () => {
      const res = await request(app)
        .post('/notifications')
        .set('x-user-id', '123')
        .send({});

      expect(res.statusCode).toEqual(400);
    });

    it('should return 500 if database throws error', async () => {
      db.query.mockRejectedValue(new Error('DB error'));
      const res = await request(app)
        .post('/notifications')
        .set('x-user-id', '123')
        .send({ message: 'Hello World' });

      expect(res.statusCode).toEqual(500);
    });
  });

  describe('GET /notifications', () => {
    it('should list notifications successfully', async () => {
      const mockDate = new Date();
      db.query.mockResolvedValue({
        rows: [
          { id: 1, message: 'Hello', is_read: false, created_at: mockDate },
          { id: 2, message: 'World', is_read: true, created_at: mockDate }
        ]
      });

      const res = await request(app)
        .get('/notifications')
        .set('x-user-id', '123');

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].id).toEqual(1);
      expect(res.body[0].message).toEqual('Hello');
      expect(res.body[0].isRead).toEqual(false);
      expect(res.body[0].createdAt).toEqual(mockDate.toISOString());
    });

    it('should return 401 if missing user ID', async () => {
      const res = await request(app).get('/notifications');
      expect(res.statusCode).toEqual(401);
    });

    it('should return 500 if database throws error', async () => {
      db.query.mockRejectedValue(new Error('DB error'));
      const res = await request(app)
        .get('/notifications')
        .set('x-user-id', '123');

      expect(res.statusCode).toEqual(500);
    });
  });
});
