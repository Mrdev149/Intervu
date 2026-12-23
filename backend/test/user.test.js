const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');

const auth = require('../middleware/auth');
auth.authenticate = function (req, res, next) {
  req.user = {
    _id: 'test-user-id',
    name: 'Test User',
    email: 'test@example.com',
  };
  next();
};

const userRouter = require('../routes/user');

const app = express();
app.use(express.json());
app.use('/api/user', userRouter);

test('profile route returns the current user', async function () {
  const response = await request(app).get('/api/user/profile');

  assert.equal(response.status, 200);
  assert.equal(response.body.user.name, 'Test User');
  assert.equal(response.body.user.email, 'test@example.com');
});
