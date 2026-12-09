const mongoose = require('mongoose');

const flagSchema = new mongoose.Schema({
  flagType: {
    type: String,
    required: true,
    enum: ['organizer', 'attendee']
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  targetEmail: {
    type: String,
    required: true
  },
  targetName: {
    type: String,
    required: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

flagSchema.index(
  { createdBy: 1, eventId: 1, flagType: 1, targetEmail: 1 },
  { unique: true }
);

module.exports = mongoose.model('Flag', flagSchema);
