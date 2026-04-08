const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
require('dotenv').config();

const TEST_DB = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/finance_test';
let adminToken, viewerToken, recordId;

beforeAll(async () => {
  await mongoose.connect(TEST_DB);

  const adminRes = await request(app).post('/api/auth/register').send({
    name: 'Admin', email: 'admin2@test.com', password: 'pass123', role: 'admin',
  });
  adminToken = adminRes.body.data.token;

  const viewerRes = await request(app).post('/api/auth/register').send({
    name: 'Viewer', email: 'viewer@test.com', password: 'pass123', role: 'viewer',
  });
  viewerToken = viewerRes.body.data.token;
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Financial Records Endpoints', () => {
  test('POST /api/records - admin should create record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 5000, type: 'income', category: 'salary', notes: 'Monthly salary' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.record.amount).toBe(5000);
    recordId = res.body.data.record._id;
  });

  test('POST /api/records - viewer should be forbidden', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 100, type: 'expense', category: 'food' });
    expect(res.statusCode).toBe(403);
  });

  test('GET /api/records - viewer should read records', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.records)).toBe(true);
  });

  test('PUT /api/records/:id - admin should update record', async () => {
    const res = await request(app)
      .put(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 6000 });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.record.amount).toBe(6000);
  });

  test('DELETE /api/records/:id - admin should soft delete record', async () => {
    const res = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
  });
});
