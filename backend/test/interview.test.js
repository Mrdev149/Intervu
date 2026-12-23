const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');

const auth = require('../middleware/auth');
auth.authenticate = function (req, res, next) {
  req.user = { _id: 'test-user-id' };
  next();
};

const interviewRouter = require('../routes/interview');

const app = express();
app.use(express.json());
app.use('/api/interview', interviewRouter);

test('interview create rejects an invalid resume ID', async function () {
  const response = await request(app)
    .post('/api/interview/create')
    .send({ resumeId: 'not-an-id' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'A valid resume ID is required');
});

test('interview create rejects an invalid interview type', async function () {
  const response = await request(app)
    .post('/api/interview/create')
    .send({
      resumeId: '507f1f77bcf86cd799439011',
      interviewType: 'unknown',
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid interview type');
});

test('interview create rejects an invalid difficulty', async function () {
  const response = await request(app)
    .post('/api/interview/create')
    .send({
      resumeId: '507f1f77bcf86cd799439011',
      difficulty: 'unknown',
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid difficulty');
});

test('answer submission requires a question ID and answer', async function () {
  const response = await request(app)
    .post('/api/interview/not-an-id/answer')
    .send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Question ID and answer are required');
});

test('answer submission rejects an invalid question index', async function () {
  const response = await request(app)
    .post('/api/interview/not-an-id/answer')
    .send({
      questionId: 'question-1',
      answer: 'My answer',
      questionIndex: -1,
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid question index');
});

test('question route rejects an invalid question index', async function () {
  const response = await request(app)
    .get('/api/interview/not-an-id/question/not-an-index');

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid question index');
});

test('anti-cheat route requires an event', async function () {
  const response = await request(app)
    .post('/api/interview/not-an-id/anticheat')
    .send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Event is required');
});
