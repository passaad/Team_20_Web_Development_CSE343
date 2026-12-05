const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const recordTransaction = require('../helpers/recordTransaction');
const { makeToken } = require('../helpers/auth');
const asyncHandler = require('../helpers/asyncHandler');
const { requireAuth } = require('../middleware/requireAuth');
const {
  requireText,
  requireEmail,
  requirePassword,
  requireRole,
  requireNumber
} = require('../helpers/validation');

const router = express.Router();

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    balance: user.balance || 0
  };
}

router.get('/me', requireAuth, asyncHandler(async function (req, res) {
  const user = await User.findById(req.user.id);
  if (user === null) {
    return res.status(404).json({ message: 'User not found.' });
  }
  res.json({ user: publicUser(user) });
}));

router.post('/add-money', requireAuth, asyncHandler(async function (req, res) {
  const body = req.body || {};
  const amount = requireNumber(body.amount, 'Please enter an amount.');
  if (amount <= 0) {
    throw new Error('Amount must be more than 0.');
  }

  const updated = await User.findOneAndUpdate(
    { _id: req.user.id },
    { $inc: { balance: amount } },
    { new: true }
  );
  if (updated === null) {
    return res.status(404).json({ message: 'User not found.' });
  }

  await recordTransaction(
    updated._id,
    'add-money',
    amount,
    updated.balance,
    'Money added to balance',
    {}
  );

  res.json({ user: publicUser(updated) });
}));

router.get('/transactions', requireAuth, asyncHandler(async function (req, res) {
  const transactions = await Transaction.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(100);

  const result = [];
  for (let i = 0; i < transactions.length; i++) {
    const transaction = transactions[i];

    let eventId = null;
    if (transaction.eventId) {
      eventId = transaction.eventId.toString();
    }

    let bookingId = null;
    if (transaction.bookingId) {
      bookingId = transaction.bookingId.toString();
    }

    result.push({
      id: transaction._id.toString(),
      kind: transaction.kind,
      amount: transaction.amount,
      balanceAfter: transaction.balanceAfter,
      description: transaction.description,
      eventId: eventId,
      bookingId: bookingId,
      date: transaction.createdAt
    });
  }

  res.json(result);
}));

router.post('/register', asyncHandler(async function (req, res) {
  const body = req.body || {};
  const name = requireText(body.name, 'Please enter your name.');
  const email = requireEmail(body.email);
  const password = requirePassword(body.password);
  const role = requireRole(body.role);

  const existing = await User.findOne({ email: email });
  if (existing !== null) {
    throw new Error('That email is already used.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name,
    email: email,
    passwordHash: passwordHash,
    role: role
  });

  res.status(201).json({
    token: makeToken(user),
    user: publicUser(user)
  });
}));

router.post('/login', asyncHandler(async function (req, res) {
  const body = req.body || {};
  const email = requireEmail(body.email);
  const password = requireText(body.password, 'Please enter your password.');

  const user = await User.findOne({ email: email });
  if (user === null) {
    throw new Error('Email or password is wrong.');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (matches === false) {
    throw new Error('Email or password is wrong.');
  }

  res.json({
    token: makeToken(user),
    user: publicUser(user)
  });
}));

module.exports = router;
