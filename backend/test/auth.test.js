const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const authRouter = require('../routes/auth');

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

test('registration rejects bad input', async function () {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: '', email: 'not-an-email', password: '123' });

  assert.equal(response.status, 400);
  assert.equal(Array.isArray(response.body.errors), true);
});

test('current user route requires a token', async function () {
  const response = await request(app).get('/api/auth/me');

  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Authentication required');
});

test('current user route rejects a bad token', async function () {
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid-token');

  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Invalid token');
});
