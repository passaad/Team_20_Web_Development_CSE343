const { readToken } = require('../helpers/auth');

function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (header === undefined) {
    return res.status(401).json({ message: 'Please log in.' });
  }

  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ message: 'Please log in.' });
  }

  try {
    req.user = readToken(parts[1]);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Your login expired. Please log in again.' });
  }
}

function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (header === undefined) {
    next();
    return;
  }

  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    next();
    return;
  }

  try {
    req.user = readToken(parts[1]);
  } catch (error) {
  }
  next();
}

function requireRole(role) {
  return function checkRole(req, res, next) {
    if (req.user.role !== role) {
      return res.status(403).json({ message: 'This page is for ' + role + ' accounts.' });
    }
    next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole };
