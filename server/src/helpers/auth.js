const jwt = require('jsonwebtoken');
const config = require('../config');

function makeToken(user) {
  const payload = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role
  };
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
}

function readToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

module.exports = { makeToken, readToken };
