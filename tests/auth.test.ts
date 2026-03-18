import request from 'supertest';
import { app, cleanDB } from './helpers/setup';

beforeEach(async () => {
  await cleanDB();
});

describe('POST /api/auth/register', () => {
  it('should register a new user and return 201 with token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Igor', email: 'igor@finwise.com', password: '123456' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({ name: 'Igor', email: 'igor@finwise.com' });
  });

  it('should return 400 for duplicate email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Igor', email: 'igor@finwise.com', password: '123456' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Igor 2', email: 'igor@finwise.com', password: '654321' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already registered/i);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Igor', email: 'igor@finwise.com', password: '123456' });
  });

  it('should login and return 200 with token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'igor@finwise.com', password: '123456' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('igor@finwise.com');
  });

  it('should return 401 for wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'igor@finwise.com', password: 'wrongpass' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });

  it('should return 401 for unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@finwise.com', password: '123456' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });
});
