const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');

const auth = require('../middleware/auth');
auth.authenticate = function (req, res, next) {
  req.user = { _id: 'test-user-id' };
  next();
};

const evaluationRouter = require('../routes/evaluation');

const app = express();
app.use(express.json());
app.use('/api/evaluation', evaluationRouter);

test('report route rejects an invalid interview ID', async function () {
  const response = await request(app)
    .get('/api/evaluation/not-an-id/report');

  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid interview ID');
});
