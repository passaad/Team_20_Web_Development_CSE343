const express = require('express');
const Event = require('../models/Event');
const Comment = require('../models/Comment');
const asyncHandler = require('../helpers/asyncHandler');
const { requireAuth, optionalAuth, requireRole } = require('../middleware/requireAuth');
const { eventJson } = require('../helpers/shape');
const { requireText, requireWholeNumber } = require('../helpers/validation');
const { cancelEventWithRefunds } = require('../services/bookingService');

const router = express.Router();

function cleanEventInput(body, requireAll) {
  const data = {};

  if (body.title !== undefined || requireAll) {
    data.title = requireText(body.title, 'Please enter a title.');
  }
  if (body.description !== undefined) {
    data.description = String(body.description || '').trim();
  } else {
    if (requireAll) {
      data.description = '';
    }
  }
  if (body.category !== undefined || requireAll) {
    data.category = requireText(body.category, 'Please enter a category.');
  }
  if (body.startsAt !== undefined || requireAll) {
    const value = requireText(body.startsAt, 'Please enter a date and time.');
    const time = new Date(value).getTime();
    if (Number.isNaN(time)) {
      throw new Error('Please enter a valid date and time.');
    }
    data.startsAt = new Date(value);
  }
  if (body.venue !== undefined || requireAll) {
    data.venue = requireText(body.venue, 'Please enter a venue.');
  }
  if (body.imageUrl !== undefined) {
    data.imageUrl = String(body.imageUrl || '').trim();
  } else {
    if (requireAll) {
      data.imageUrl = '';
    }
  }

  return data;
}

function cleanTicketsForCreate(rows) {
  if (Array.isArray(rows) === false || rows.length === 0) {
    throw new Error('Add at least one ticket type.');
  }

  const clean = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = requireText(row.name, 'Each ticket needs a name.');
    const price = Number(row.price);
    const quantity = requireWholeNumber(row.quantity, 'Each ticket needs a whole number of seats.');

    if (Number.isFinite(price) === false || price < 0) {
      throw new Error('Each ticket needs a price of 0 or more.');
    }
    if (quantity < 1) {
      throw new Error('Each ticket needs a whole number of seats.');
    }

    clean.push({
      name: name,
      price: price,
      quantity: quantity,
      sold: 0
    });
  }

  return clean;
}

function validateTicketUpdateRows(rows, existingTickets) {
  if (Array.isArray(rows) === false || rows.length === 0) {
    throw new Error('Add at least one ticket type.');
  }

  const clean = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = requireText(row.name, 'Each ticket needs a name.');
    const price = Number(row.price);
    const quantity = requireWholeNumber(row.quantity, 'Each ticket needs a whole number of seats.');

    if (Number.isFinite(price) === false || price < 0) {
      throw new Error('Each ticket needs a price of 0 or more.');
    }
    if (quantity < 1) {
      throw new Error('Each ticket needs a whole number of seats.');
    }

    let id = null;
    let sold = 0;
    if (row.id !== undefined && row.id !== null && row.id !== '') {
      for (let j = 0; j < existingTickets.length; j++) {
        if (existingTickets[j]._id.toString() === String(row.id)) {
          id = existingTickets[j]._id;
          sold = existingTickets[j].sold;
        }
      }
    }

    if (quantity < sold) {
      throw new Error('You cannot set seats lower than already sold (' + sold + ').');
    }

    clean.push({
      id: id,
      name: name,
      price: price,
      quantity: quantity
    });
  }

  return clean;
}

async function applyTicketUpdates(event, rows) {
  const existingTickets = event.tickets;
  const cleanRows = validateTicketUpdateRows(rows, existingTickets);

  const keptIds = [];
  for (let i = 0; i < cleanRows.length; i++) {
    if (cleanRows[i].id !== null) {
      keptIds.push(cleanRows[i].id.toString());
    }
  }

  const idsToRemove = [];
  for (let i = 0; i < existingTickets.length; i++) {
    const ticket = existingTickets[i];
    if (keptIds.indexOf(ticket._id.toString()) === -1) {
      if (ticket.sold > 0) {
        throw new Error('Tickets with sales cannot be removed.');
      }
      idsToRemove.push(ticket._id);
    }
  }

  for (let i = 0; i < cleanRows.length; i++) {
    const row = cleanRows[i];

    if (row.id === null) {
      await Event.updateOne(
        { _id: event._id },
        {
          $push: {
            tickets: { name: row.name, price: row.price, quantity: row.quantity, sold: 0 }
          }
        }
      );
    } else {
      const result = await Event.updateOne(
        {
          _id: event._id,
          tickets: {
            $elemMatch: { _id: row.id, sold: { $lte: row.quantity } }
          }
        },
        {
          $set: {
            'tickets.$.name': row.name,
            'tickets.$.price': row.price,
            'tickets.$.quantity': row.quantity
          }
        }
      );

      if (result.matchedCount === 0) {
        throw new Error('You cannot set seats lower than already sold.');
      }
    }
  }

  if (idsToRemove.length > 0) {
    await Event.updateOne(
      { _id: event._id },
      { $pull: { tickets: { _id: { $in: idsToRemove }, sold: 0 } } }
    );

    const after = await Event.findById(event._id);
    for (let i = 0; i < idsToRemove.length; i++) {
      for (let j = 0; j < after.tickets.length; j++) {
        if (after.tickets[j]._id.toString() === idsToRemove[i].toString()) {
          throw new Error('Tickets with sales cannot be removed.');
        }
      }
    }
  }

  return await Event.findById(event._id);
}

function escapeRegex(text) {
  const special = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'];
  let result = '';

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    if (special.indexOf(character) !== -1) {
      result = result + '\\';
    }
    result = result + character;
  }

  return result;
}

async function addRatingInfo(events) {
  const ids = [];
  for (let i = 0; i < events.length; i++) {
    ids.push(events[i]._id);
  }

  const groups = await Comment.aggregate([
    { $match: { eventId: { $in: ids } } },
    { $group: { _id: '$eventId', average: { $avg: '$stars' }, count: { $sum: 1 } } }
  ]);

  const result = [];
  for (let i = 0; i < events.length; i++) {
    const item = eventJson(events[i]);
    item.rating = { average: null, count: 0 };

    for (let j = 0; j < groups.length; j++) {
      if (groups[j]._id.toString() === events[i]._id.toString()) {
        item.rating = {
          average: Number(groups[j].average.toFixed(1)),
          count: groups[j].count
        };
      }
    }

    result.push(item);
  }

  return result;
}

router.get('/', optionalAuth, asyncHandler(async function (req, res) {
  const query = {};
  const isMine = req.query.mine === 'true';

  const startsAtFilter = {};
  if (isMine === false) {
    query.status = 'Active';
    startsAtFilter.$gt = new Date();
  }

  if (req.query.category) {
    query.category = String(req.query.category);
  }
  if (req.query.date) {
    const start = new Date(String(req.query.date) + 'T00:00:00');
    if (Number.isNaN(start.getTime()) === false) {
      startsAtFilter.$gte = start;
    }
  }
  if (Object.keys(startsAtFilter).length > 0) {
    query.startsAt = startsAtFilter;
  }
  if (req.query.search) {
    const text = String(req.query.search).trim();
    if (text !== '') {
      const safeText = escapeRegex(text);
      query.$or = [
        { title: { $regex: safeText, $options: 'i' } },
        { venue: { $regex: safeText, $options: 'i' } }
      ];
    }
  }
  if (isMine) {
    if (!req.user) {
      return res.status(401).json({ message: 'Please log in.' });
    }
    query.organizerId = req.user.id;
  }

  const events = await Event.find(query).sort({ startsAt: 1 });
  const result = await addRatingInfo(events);
  res.json(result);
}));

router.get('/:id', asyncHandler(async function (req, res) {
  const event = await Event.findById(req.params.id);
  if (event === null) {
    return res.status(404).json({ message: 'Event not found.' });
  }

  const list = [event];
  const result = await addRatingInfo(list);
  res.json(result[0]);
}));

router.post('/', requireAuth, requireRole('organizer'), asyncHandler(async function (req, res) {
  const body = req.body || {};
  const data = cleanEventInput(body, true);
  const tickets = cleanTicketsForCreate(body.tickets);

  const event = await Event.create({
    organizerId: req.user.id,
    organizerName: req.user.name,
    organizerEmail: req.user.email,
    title: data.title,
    description: data.description,
    category: data.category,
    startsAt: data.startsAt,
    venue: data.venue,
    imageUrl: data.imageUrl,
    status: 'Active',
    tickets: tickets
  });

  res.status(201).json(eventJson(event));
}));

router.put('/:id', requireAuth, requireRole('organizer'), asyncHandler(async function (req, res) {
  const event = await Event.findById(req.params.id);
  if (event === null) {
    return res.status(404).json({ message: 'Event not found.' });
  }
  if (event.organizerId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'You can only edit your own events.' });
  }

  const body = req.body || {};
  const data = cleanEventInput(body, false);

  const fieldNames = Object.keys(data);
  if (fieldNames.length > 0) {
    await Event.updateOne({ _id: event._id }, { $set: data });
  }

  let updated = await Event.findById(event._id);
  if (body.tickets !== undefined) {
    updated = await applyTicketUpdates(updated, body.tickets);
  }

  res.json(eventJson(updated));
}));

router.post('/:id/cancel', requireAuth, requireRole('organizer'), asyncHandler(async function (req, res) {
  const event = await Event.findById(req.params.id);
  if (event === null) {
    return res.status(404).json({ message: 'Event not found.' });
  }
  if (event.organizerId.toString() !== req.user.id) {
    return res.status(403).json({ message: 'You can only cancel your own events.' });
  }

  const result = await cancelEventWithRefunds(event);
  res.json(eventJson(result));
}));

module.exports = router;
module.exports.applyTicketUpdates = applyTicketUpdates;
module.exports.escapeRegex = escapeRegex;
