const crypto = require('crypto');

function makeBookingCode() {
  const bytes = crypto.randomBytes(4);
  const letters = bytes.toString('hex').toUpperCase();
  return 'TKT-' + letters;
}

module.exports = { makeBookingCode };
