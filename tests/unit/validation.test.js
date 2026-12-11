// request validation, these requests are rejected before reaching the database
const path = require('path');
const request = require('supertest');
const app = require('../../src/app');

describe('POST /api/upload', () => {
  it('returns 400 when no file is sent', async () => {
    const res = await request(app).post('/api/upload');
    expect(res.status).toBe(400);
  });

  it('returns 400 for unsupported file types', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('file', Buffer.from('hello'), 'notes.txt');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/xlsx and .csv/);
  });
});

describe('GET /api/policies/search', () => {
  it('returns 400 when username is missing', async () => {
    const res = await request(app).get('/api/policies/search');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('username is required');
  });
});

describe('POST /api/messages/schedule', () => {
  it('returns 400 when fields are missing', async () => {
    const res = await request(app).post('/api/messages/schedule').send({ message: 'hi' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for a date in the past', async () => {
    const res = await request(app)
      .post('/api/messages/schedule')
      .send({ message: 'hi', day: '2020-01-01', time: '10:00' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/future/);
  });

  it('returns 400 for an invalid time', async () => {
    const res = await request(app)
      .post('/api/messages/schedule')
      .send({ message: 'hi', day: 'monday', time: '30:00' });
    expect(res.status).toBe(400);
  });
});

describe('GET /health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
