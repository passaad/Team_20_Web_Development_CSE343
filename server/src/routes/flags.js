const express = require('express');
const Flag = require('../models/Flag');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const asyncHandler = require('../helpers/asyncHandler');
const { requireAuth } = require('../middleware/requireAuth');
const { requireText } = require('../helpers/validation');

const router = express.Router();

function flagJson(flag) {
  return {
    id: flag._id.toString(),
    flagType: flag.flagType,
    eventId: flag.eventId.toString(),
    targetEmail: flag.targetEmail,
    targetName: flag.targetName,
    reason: flag.reason,
    date: flag.createdAt.toISOString().slice(0, 10)
  };
}

router.get('/', requireAuth, asyncHandler(async function (req, res) {
  const query = { createdBy: req.user.id };
  if (req.query.flagType) {
    query.flagType = String(req.query.flagType);
  }
  if (req.query.eventId) {
    query.eventId = String(req.query.eventId);
  }

  const flags = await Flag.find(query).sort({ createdAt: -1 });
  const result = [];
  for (let i = 0; i < flags.length; i++) {
    result.push(flagJson(flags[i]));
  }
  res.json(result);
}));

router.post('/', requireAuth, asyncHandler(async function (req, res) {
  const body = req.body || {};
  const flagType = requireText(body.flagType, 'Please choose who you are flagging.');
  const eventId = requireText(body.eventId, 'Please choose an event.');
  const reason = requireText(body.reason, 'Please enter a reason.');

  if (flagType !== 'organizer' && flagType !== 'attendee') {
    throw new Error('Please choose who you are flagging.');
  }
  if (flagType === 'organizer' && req.user.role !== 'attendee') {
    throw new Error('Only attendees can flag organizers.');
  }
  if (flagType === 'attendee' && req.user.role !== 'organizer') {
    throw new Error('Only organizers can flag attendees.');
  }

  const event = await Event.findById(eventId);
  if (event === null) {
    throw new Error('Event not found.');
  }

  let targetEmail = '';
  let targetName = '';

  if (flagType === 'organizer') {
    const myBooking = await Booking.findOne({ eventId: event._id, attendeeId: req.user.id });
    if (myBooking === null) {
      throw new Error('You can only flag an organizer for an event you booked.');
    }
    targetEmail = event.organizerEmail;
    targetName = event.organizerName;
  } else {
    if (event.organizerId.toString() !== req.user.id) {
      throw new Error('This is not your event.');
    }

    const email = requireText(body.targetEmail, 'Please choose the attendee to flag.');
    const booking = await Booking.findOne({ eventId: eventId, attendeeEmail: email });
    if (booking === null) {
      throw new Error('That attendee did not book this event.');
    }
    targetEmail = booking.attendeeEmail;
    targetName = booking.attendeeName;
  }

  const flag = await Flag.create({
    flagType: flagType,
    eventId: event._id,
    targetEmail: targetEmail,
    targetName: targetName,
    reason: reason,
    createdBy: req.user.id
  });

  res.status(201).json(flagJson(flag));
}));

module.exports = router;
