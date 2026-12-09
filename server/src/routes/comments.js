const express = require('express');
const Comment = require('../models/Comment');
const Booking = require('../models/Booking');
const asyncHandler = require('../helpers/asyncHandler');
const { requireAuth, requireRole } = require('../middleware/requireAuth');
const { requireText, requireWholeNumber } = require('../helpers/validation');

const router = express.Router();

function commentJson(comment) {
  return {
    id: comment._id.toString(),
    eventId: comment.eventId.toString(),
    attendeeName: comment.attendeeName,
    text: comment.text,
    stars: comment.stars,
    createdAt: comment.createdAt
  };
}

router.get('/:eventId', asyncHandler(async function (req, res) {
  const comments = await Comment.find({ eventId: req.params.eventId }).sort({ createdAt: -1 });

  const result = [];
  for (let i = 0; i < comments.length; i++) {
    result.push(commentJson(comments[i]));
  }
  res.json(result);
}));

router.post('/', requireAuth, requireRole('attendee'), asyncHandler(async function (req, res) {
  const body = req.body || {};
  const eventId = requireText(body.eventId, 'Please choose an event.');
  const text = requireText(body.text, 'Please write a comment.');
  const stars = requireWholeNumber(body.stars, 'Please choose 1 to 5 stars.');

  if (stars < 1 || stars > 5) {
    throw new Error('Please choose 1 to 5 stars.');
  }

  const booking = await Booking.findOne({
    eventId: eventId,
    attendeeId: req.user.id,
    status: 'Confirmed'
  });
  if (booking === null) {
    throw new Error('Only attendees with a confirmed booking can comment.');
  }

  const comment = await Comment.create({
    eventId: eventId,
    attendeeId: req.user.id,
    attendeeName: req.user.name,
    text: text,
    stars: stars
  });

  res.status(201).json(commentJson(comment));
}));

module.exports = router;
