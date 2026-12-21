import { api } from '../api.js';

export async function flagsFor(eventId, email) {
  const flags = await api('/flags?flagType=attendee&eventId=' + encodeURIComponent(eventId));
  const mine = [];

  for (let i = 0; i < flags.length; i++) {
    if (flags[i].targetEmail === email) {
      mine.push(flags[i]);
    }
  }
  return mine;
}

export async function flagGuest(booking, reason) {
  if (booking.status !== 'Confirmed') {
    throw new Error('Only confirmed attendees can be flagged.');
  }
  if (reason.trim() === '') {
    throw new Error('Please enter a reason.');
  }

  return api('/flags', {
    method: 'POST',
    body: {
      flagType: 'attendee',
      eventId: booking.eventId,
      targetEmail: booking.attendeeEmail,
      reason: reason.trim()
    }
  });
}
