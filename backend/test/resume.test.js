const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');

const auth = require('../middleware/auth');
auth.authenticate = function (req, res, next) {
  req.user = { _id: 'test-user-id' };
  next();
};

const resumeRouter = require('../routes/resume');

const app = express();
app.use(express.json());
app.use('/api/resume', resumeRouter);

test('resume upload requires a file', async function () {
  const response = await request(app).post('/api/resume/upload');

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'A resume file is required');
});

test('resume status rejects an invalid ID', async function () {
  const response = await request(app).get('/api/resume/not-an-id/status');

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid resume ID');
});

test('resume details rejects an invalid ID', async function () {
  const response = await request(app).get('/api/resume/not-an-id');

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid resume ID');
});

test('resume delete rejects an invalid ID', async function () {
  const response = await request(app).delete('/api/resume/not-an-id');

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid resume ID');
});
