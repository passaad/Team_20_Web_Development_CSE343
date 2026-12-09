const express = require('express');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const asyncHandler = require('../helpers/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/requireAuth');
const { bookingJson } = require('../helpers/shape');
const {
  bookTicket,
  cancelBooking,
  checkInBooking
} = require('../services/bookingService');
const { requireText } = require('../helpers/validation');

const router = express.Router();

router.post('/', requireAuth, requireRole('attendee'), asyncHandler(async function (req, res) {
  const body = req.body || {};
  const eventId = requireText(body.eventId, 'Please choose an event.');
  const ticketId = requireText(body.ticketId, 'Please choose a ticket type.');

  const booking = await bookTicket(eventId, ticketId, body.quantity, req.user);
  res.status(201).json(bookingJson(booking));
}));

router.get('/mine', requireAuth, requireRole('attendee'), asyncHandler(async function (req, res) {
  const bookings = await Booking.find({ attendeeId: req.user.id }).sort({ createdAt: -1 });

  const result = [];
  for (let i = 0; i < bookings.length; i++) {
    result.push(bookingJson(bookings[i]));
  }
  res.json(result);
}));

router.get('/event/:eventId', requireAuth, requireRole('organizer'), asyncHandler(async function (req, res) {
  const event = await Event.findById(req.params.eventId);
  if (event === null) {
    return res.status(404).json({ message: 'Event not found.' });
  }
  if (event.organizerId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'This is not your event.' });
  }

  const bookings = await Booking.find({ eventId: event._id }).sort({ createdAt: -1 });
  const result = [];
  for (let i = 0; i < bookings.length; i++) {
    result.push(bookingJson(bookings[i]));
  }
  res.json(result);
}));

router.patch('/:id/cancel', requireAuth, requireRole('attendee'), asyncHandler(async function (req, res) {
  const booking = await Booking.findById(req.params.id);
  if (booking === null) {
    return res.status(404).json({ message: 'Booking not found.' });
  }
  if (booking.attendeeId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'This is not your booking.' });
  }

  const cancelled = await cancelBooking(booking);
  res.json(bookingJson(cancelled));
}));

router.patch('/:id/checkin', requireAuth, requireRole('organizer'), asyncHandler(async function (req, res) {
  const booking = await Booking.findById(req.params.id);
  if (booking === null) {
    return res.status(404).json({ message: 'Booking not found.' });
  }

  const event = await Event.findById(booking.eventId);
  if (event === null || event.organizerId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'This is not your event.' });
  }

  const checkedIn = await checkInBooking(booking);
  res.json(bookingJson(checkedIn));
}));

router.post('/checkin', requireAuth, requireRole('organizer'), asyncHandler(async function (req, res) {
  const body = req.body || {};
  const code = requireText(body.code, 'Please enter a ticket code.').toUpperCase();

  const booking = await Booking.findOne({ code: code });
  if (booking === null) {
    return res.status(404).json({ message: 'No ticket has that code.' });
  }

  const event = await Event.findById(booking.eventId);
  if (event === null || event.organizerId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'This is not your event.' });
  }

  const checkedIn = await checkInBooking(booking);
  res.json(bookingJson(checkedIn));
}));

module.exports = router;
