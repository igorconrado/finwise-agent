import 'dotenv/config';

// Remove API key so tests use mock agent (not real Anthropic API)
delete process.env.ANTHROPIC_API_KEY;

import request from 'supertest';
import app from '../../src/app';
import prisma from '../../src/config/prisma';
import path from 'path';

export async function cleanDB() {
  await prisma.insight.deleteMany();
  await prisma.report.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.analysis.deleteMany();
  await prisma.user.deleteMany();
}

export async function registerUser(
  name = 'Test User',
  email = 'test@finwise.com',
  password = '123456',
) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });
  return res.body.token as string;
}

export async function uploadCSV(token: string, month = 3, year = 2026) {
  const csvPath = path.resolve(__dirname, '../../sample-data/transactions.csv');
  const res = await request(app)
    .post('/api/upload')
    .set('Authorization', `Bearer ${token}`)
    .attach('file', csvPath)
    .field('month', month)
    .field('year', year);
  return res.body.id as string;
}

export { app, prisma };
