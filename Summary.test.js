const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
require('dotenv').config();

const TEST_DB = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/finance_test';
let adminToken, analystToken, viewerToken;

beforeAll(async () => {
  await mongoose.connect(TEST_DB);

  const a = await request(app).post('/api/auth/register').send({
    name: 'Admin', email: 'adm3@test.com', password: 'pass123', role: 'admin',
  });
  adminToken = a.body.data.token;

  const b = await request(app).post('/api/auth/register').send({
    name: 'Analyst', email: 'analyst@test.com', password: 'pass123', role: 'analyst',
  });
  analystToken = b.body.data.token;

  const c = await request(app).post('/api/auth/register').send({
    name: 'Viewer', email: 'viewer2@test.com', password: 'pass123', role: 'viewer',
  });
  viewerToken = c.body.data.token;

  // Seed some records
  await request(app).post('/api/records').set('Authorization', `Bearer ${adminToken}`)
    .send({ amount: 10000, type: 'income', category: 'salary' });
  await request(app).post('/api/records').set('Authorization', `Bearer ${adminToken}`)
    .send({ amount: 2000, type: 'expense', category: 'food' });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Summary Endpoints', () => {
  test('GET /api/summary/overview - analyst can access', async () => {
    const res = await request(app)
      .get('/api/summary/overview')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.overview.totalIncome).toBeDefined();
  });

  test('GET /api/summary/overview - viewer is forbidden', async () => {
    const res = await request(app)
      .get('/api/summary/overview')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(403);
  });

  test('GET /api/summary/by-category - admin can access', async () => {
    const res = await request(app)
      .get('/api/summary/by-category')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.categories)).toBe(true);
  });

  test('GET /api/summary/monthly-trends - analyst can access', async () => {
    const res = await request(app)
      .get('/api/summary/monthly-trends')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.trends.length).toBe(12);
  });

  test('GET /api/summary/recent - all roles can access', async () => {
    const res = await request(app)
      .get('/api/summary/recent')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(200);
  });
});
