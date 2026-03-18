import request from 'supertest';
import { app, cleanDB, registerUser, uploadCSV } from './helpers/setup';

let token: string;
let analysisId: string;

beforeEach(async () => {
  await cleanDB();
  token = await registerUser();
  analysisId = await uploadCSV(token);
});

describe('POST /api/analysis/:id/run', () => {
  it('should run analysis and return AWAITING_REVIEW with 5 insights', async () => {
    const res = await request(app)
      .post(`/api/analysis/${analysisId}/run`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('AWAITING_REVIEW');
    expect(res.body.insights).toHaveLength(5);
    expect(res.body.transactions).toHaveLength(20);
  });
});

describe('GET /api/analysis', () => {
  it('should return list of analyses', async () => {
    const res = await request(app)
      .get('/api/analysis')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(analysisId);
  });
});

describe('GET /api/analysis/:id', () => {
  it('should return analysis with transactions and insights', async () => {
    const res = await request(app)
      .get(`/api/analysis/${analysisId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(analysisId);
    expect(res.body.transactions).toHaveLength(20);
    expect(Array.isArray(res.body.insights)).toBe(true);
  });
});

describe('PATCH /api/analysis/:id/insights/:insightId/review', () => {
  it('should approve an insight', async () => {
    await request(app)
      .post(`/api/analysis/${analysisId}/run`)
      .set('Authorization', `Bearer ${token}`);

    const analysis = await request(app)
      .get(`/api/analysis/${analysisId}`)
      .set('Authorization', `Bearer ${token}`);

    const insightId = analysis.body.insights[0].id;

    const res = await request(app)
      .patch(`/api/analysis/${analysisId}/insights/${insightId}/review`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'APPROVED', humanFeedback: 'Looks good' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('APPROVED');
    expect(res.body.humanFeedback).toBe('Looks good');
  });
});

describe('POST /api/analysis/:id/report', () => {
  it('should generate report after all insights are reviewed', async () => {
    const runRes = await request(app)
      .post(`/api/analysis/${analysisId}/run`)
      .set('Authorization', `Bearer ${token}`);

    const bulkReview = runRes.body.insights.map((i: { id: string }) => ({
      insightId: i.id,
      status: 'APPROVED',
    }));

    await request(app)
      .post(`/api/analysis/${analysisId}/insights/bulk-review`)
      .set('Authorization', `Bearer ${token}`)
      .send(bulkReview);

    const res = await request(app)
      .post(`/api/analysis/${analysisId}/report`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('summary');
    expect(res.body).toHaveProperty('topCategories');
    expect(res.body).toHaveProperty('balance');
    expect(res.body).toHaveProperty('savingsRate');
  });
});
