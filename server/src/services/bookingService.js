const Event = require('../models/Event');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { makeBookingCode } = require('../helpers/codes');
const { makeQrDataUrl } = require('../helpers/qr');
const recordTransaction = require('../helpers/recordTransaction');

function findTicket(event, ticketId) {
  for (let i = 0; i < event.tickets.length; i++) {
    if (event.tickets[i]._id.toString() === String(ticketId)) {
      return event.tickets[i];
    }
  }
  return null;
}

function makeCapacityFilter(eventId, ticket, quantity) {
  const maxSold = ticket.quantity - quantity;
  const filter = {
    _id: eventId,
    status: 'Active',
    tickets: {
      $elemMatch: {
        _id: ticket._id,
        quantity: ticket.quantity,
        sold: { $lte: maxSold }
      }
    }
  };
  return filter;
}

async function deductBalance(userId, total) {
  const payer = await User.findOneAndUpdate(
    { _id: userId, balance: { $gte: total } },
    { $inc: { balance: -total } },
    { new: true }
  );

  if (payer === null) {
    throw new Error('Insufficient balance.');
  }
  return payer;
}

async function refundBalance(userId, amount) {
  await User.updateOne({ _id: userId }, { $inc: { balance: amount } });
}

async function takeSeats(eventId, ticket, quantity) {
  const filter = makeCapacityFilter(eventId, ticket, quantity);
  const updated = await Event.findOneAndUpdate(
    filter,
    { $inc: { 'tickets.$.sold': quantity } },
    { new: true }
  );

  if (updated === null) {
    throw new Error('Not enough tickets left. Someone else just booked them.');
  }
  return updated;
}

async function giveBackSeats(eventId, ticketId, quantity) {
  await Event.updateOne(
    {
      _id: eventId,
      tickets: { $elemMatch: { _id: ticketId, sold: { $gte: quantity } } }
    },
    { $inc: { 'tickets.$.sold': -quantity } }
  );
}

async function createBookingRecord(event, ticket, quantity, total, user) {
  const code = makeBookingCode();
  const qrDataUrl = await makeQrDataUrl(code);

  const booking = await Booking.create({
    eventId: event._id,
    ticketId: ticket._id,
    ticketName: ticket.name,
    eventTitle: event.title,
    attendeeId: user.id,
    attendeeEmail: user.email,
    attendeeName: user.name,
    quantity: quantity,
    total: total,
    code: code,
    qrDataUrl: qrDataUrl,
    status: 'Confirmed',
    checkedIn: false
  });

  return booking;
}

async function bookTicket(eventId, ticketId, qty, user) {
  const event = await Event.findById(eventId);
  if (event === null) {
    throw new Error('Event not found.');
  }
  if (event.status === 'Cancelled') {
    throw new Error('This event was cancelled.');
  }

  if (new Date(event.startsAt).getTime() <= Date.now()) {
    throw new Error('This event has already started, so tickets can no longer be booked.');
  }

  const ticket = findTicket(event, ticketId);
  if (ticket === null) {
    throw new Error('Ticket not found.');
  }

  const quantity = Number(qty);
  if (Number.isInteger(quantity) === false || quantity < 1) {
    throw new Error('Choose a whole number of tickets.');
  }
  if (quantity > 10) {
    throw new Error('You can book at most 10 tickets at a time.');
  }
  if (ticket.quantity - quantity < 0) {
    throw new Error('Not enough tickets left.');
  }

  const total = ticket.price * quantity;

  const payer = await deductBalance(user.id, total);

  try {
    await takeSeats(eventId, ticket, quantity);
  } catch (error) {
    await refundBalance(user.id, total);
    throw error;
  }

  let booking = null;
  try {
    booking = await createBookingRecord(event, ticket, quantity, total, user);
  } catch (error) {
    await giveBackSeats(eventId, ticket._id, quantity);
    await refundBalance(user.id, total);
    throw error;
  }

  const organizer = await User.findOneAndUpdate(
    { _id: event.organizerId },
    { $inc: { balance: total } },
    { new: true }
  );

  await recordTransaction(
    user.id,
    'booking',
    -total,
    payer.balance,
    'Booking: ' + event.title + ' - ' + quantity + ' x ' + ticket.name,
    { eventId: event._id, bookingId: booking._id }
  );

  if (organizer !== null) {
    await recordTransaction(
      event.organizerId,
      'ticket-sale',
      total,
      organizer.balance,
      'Ticket sale: ' + event.title + ' - ' + quantity + ' x ' + ticket.name,
      { eventId: event._id, bookingId: booking._id }
    );
  }

  return booking;
}

async function releaseSeats(booking) {
  await Event.updateOne(
    {
      _id: booking.eventId,
      tickets: { $elemMatch: { _id: booking.ticketId, sold: { $gte: booking.quantity } } }
    },
    { $inc: { 'tickets.$.sold': -booking.quantity } }
  );
}

async function refundBookingMoney(booking) {
  const refundedAttendee = await User.findOneAndUpdate(
    { _id: booking.attendeeId },
    { $inc: { balance: booking.total } },
    { new: true }
  );

  let attendeeBalance = 0;
  if (refundedAttendee !== null) {
    attendeeBalance = refundedAttendee.balance;
  }

  await recordTransaction(
    booking.attendeeId,
    'refund',
    booking.total,
    attendeeBalance,
    'Refund: cancelled booking ' + booking.code + ' - ' + booking.eventTitle,
    { eventId: booking.eventId, bookingId: booking._id }
  );

  const event = await Event.findById(booking.eventId);
  if (event !== null) {
    const debitedOrganizer = await User.findOneAndUpdate(
      { _id: event.organizerId },
      { $inc: { balance: -booking.total } },
      { new: true }
    );

    if (debitedOrganizer !== null) {
      await recordTransaction(
        event.organizerId,
        'sale-reversal',
        -booking.total,
        debitedOrganizer.balance,
        'Ticket sale reversed: booking ' + booking.code + ' was cancelled',
        { eventId: booking.eventId, bookingId: booking._id }
      );
    }
  }
}

async function cancelBookingById(bookingId, options) {
  const settings = options || {};
  const booking = await Booking.findById(bookingId);
  if (booking === null) {
    throw new Error('Booking not found.');
  }

  if (settings.skipStartedCheck !== true) {
    const event = await Event.findById(booking.eventId);
    if (event !== null && new Date(event.startsAt).getTime() <= Date.now()) {
      throw new Error('This event has already started, so this booking cannot be cancelled.');
    }
  }

  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'Confirmed', checkedIn: false },
    { status: 'Cancelled' },
    { new: true }
  );

  if (cancelled === null) {
    const current = await Booking.findById(bookingId);
    if (current === null) {
      throw new Error('Booking not found.');
    }
    if (current.status === 'Cancelled') {
      throw new Error('This booking is already cancelled.');
    }
    throw new Error('This booking was already checked in, so it cannot be cancelled.');
  }

  await releaseSeats(cancelled);
  await refundBookingMoney(cancelled);
  return cancelled;
}

async function cancelBooking(booking) {
  return await cancelBookingById(booking._id);
}

async function cancelEventWithRefunds(event) {
  const cancelled = await Event.findOneAndUpdate(
    { _id: event._id, status: 'Active' },
    { status: 'Cancelled' },
    { new: true }
  );

  if (cancelled === null) {
    return await Event.findById(event._id);
  }

  await cancelEventBookings(cancelled);
  return cancelled;
}

async function cancelEventBookings(event) {
  const bookings = await Booking.find({
    eventId: event._id,
    status: 'Confirmed',
    checkedIn: false
  });

  for (let i = 0; i < bookings.length; i++) {
    try {
      await cancelBookingById(bookings[i]._id, { skipStartedCheck: true });
    } catch (error) {
    }
  }
}

async function checkInBooking(booking) {
  const event = await Event.findById(booking.eventId);
  if (event === null || event.status === 'Cancelled') {
    throw new Error('This event is cancelled.');
  }

  const checkedIn = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'Confirmed', checkedIn: false },
    { checkedIn: true, checkedInAt: new Date() },
    { new: true }
  );

  if (checkedIn === null) {
    const current = await Booking.findById(booking._id);
    if (current !== null && current.status === 'Cancelled') {
      throw new Error('This booking is cancelled.');
    }
    throw new Error('This ticket was already checked in.');
  }

  return checkedIn;
}

module.exports = {
  bookTicket,
  cancelBooking,
  cancelBookingById,
  cancelEventBookings,
  cancelEventWithRefunds,
  checkInBooking,
  findTicket,
  makeCapacityFilter
};
