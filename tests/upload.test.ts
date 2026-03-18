import request from 'supertest';
import path from 'path';
import { app, cleanDB, registerUser } from './helpers/setup';

let token: string;

beforeEach(async () => {
  await cleanDB();
  token = await registerUser();
});

describe('POST /api/upload', () => {
  const csvPath = path.resolve(__dirname, '../sample-data/transactions.csv');

  it('should upload CSV and return 201 with analysis', async () => {
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', csvPath)
      .field('month', 3)
      .field('year', 2026);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.status).toBe('PENDING');
    expect(res.body.transactionCount).toBe(20);
  });

  it('should return 400 for duplicate month/year', async () => {
    await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', csvPath)
      .field('month', 3)
      .field('year', 2026);

    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', csvPath)
      .field('month', 3)
      .field('year', 2026);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already exists/i);
  });

  it('should return 401 without auth token', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('file', csvPath)
      .field('month', 3)
      .field('year', 2026);

    expect(res.status).toBe(401);
  });

  it('should return 400 for non-CSV file', async () => {
    const jsonPath = path.resolve(__dirname, '../package.json');
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', jsonPath)
      .field('month', 3)
      .field('year', 2026);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/csv/i);
  });
});
