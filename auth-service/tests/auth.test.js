const request = require('supertest');
const app = require('../src/index');
const db = require('../src/db');
const bcrypt = require('bcrypt');

jest.mock('../src/db');

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /auth/register', () => {
    it('should register a user successfully', async () => {
      db.query.mockResolvedValue({
        rows: [{ id: 1, email: 'test@example.com' }]
      });

      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.email).toBe('test@example.com');
      expect(db.query).toHaveBeenCalled();
    });

    it('should return 409 if email exists', async () => {
      const dbError = new Error('duplicate key value violates unique constraint');
      dbError.code = '23505';
      db.query.mockRejectedValue(dbError);

      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.statusCode).toEqual(409);
      expect(res.body.error).toBe('Email already exists');
    });

    it('should return 400 if missing fields', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'test@example.com' });

      expect(res.statusCode).toEqual(400);
    });
  });

  describe('POST /auth/login', () => {
    it('should login successfully', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      db.query.mockResolvedValue({
        rows: [{ id: 1, email: 'test@example.com', password_hash: hashedPassword }]
      });

      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('accessToken');
    });

    it('should return 401 for wrong password', async () => {
      const hashedPassword = await bcrypt.hash('password123', 10);
      db.query.mockResolvedValue({
        rows: [{ id: 1, email: 'test@example.com', password_hash: hashedPassword }]
      });

      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' });

      expect(res.statusCode).toEqual(401);
    });

    it('should return 401 for non-existent user', async () => {
      db.query.mockResolvedValue({ rows: [] });

      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'notfound@example.com', password: 'password123' });

      expect(res.statusCode).toEqual(401);
    });

    it('should return 400 if missing fields', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com' });

      expect(res.statusCode).toEqual(400);
    });
  });
});
