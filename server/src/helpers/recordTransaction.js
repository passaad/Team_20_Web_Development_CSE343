const Transaction = require('../models/Transaction');

async function recordTransaction(userId, kind, amount, balanceAfter, description, details) {
  const extra = details || {};

  let eventId = null;
  if (extra.eventId) {
    eventId = extra.eventId;
  }

  let bookingId = null;
  if (extra.bookingId) {
    bookingId = extra.bookingId;
  }

  try {
    await Transaction.create({
      userId: userId,
      kind: kind,
      amount: amount,
      balanceAfter: balanceAfter,
      description: description,
      eventId: eventId,
      bookingId: bookingId
    });
  } catch (error) {
    console.warn('Could not save the balance history entry: ' + error.message);
  }
}

module.exports = recordTransaction;
