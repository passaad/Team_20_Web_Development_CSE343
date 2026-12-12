import { api } from '../api.js';

export async function commentsFor(eventId) {
  return api('/comments/' + eventId);
}

export async function hasConfirmedBooking(eventId) {
  const bookings = await api('/bookings/mine');

  for (let i = 0; i < bookings.length; i++) {
    const booking = bookings[i];
    if (booking.eventId === eventId && booking.status === 'Confirmed') {
      return true;
    }
  }
  return false;
}

export async function addComment(eventId, text, stars) {
  if (text.trim() === '') {
    throw new Error('Write a comment first.');
  }

  return api('/comments', {
    method: 'POST',
    body: {
      eventId: eventId,
      text: text.trim(),
      stars: stars
    }
  });
}

export async function summarizeComments(eventId) {
  const result = await api('/ai/' + eventId);
  return { summary: result.summary, source: result.source };
}

export async function flagOrganizer(event, reason) {
  if (reason.trim() === '') {
    throw new Error('Please enter a reason.');
  }

  return api('/flags', {
    method: 'POST',
    body: {
      flagType: 'organizer',
      eventId: event.id,
      reason: reason.trim()
    }
  });
}
