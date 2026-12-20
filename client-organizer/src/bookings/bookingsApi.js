import { api } from '../api.js';

export async function bookingsFor(eventId) {
  return api('/bookings/event/' + eventId);
}

export async function eventById(id) {
  return api('/events/' + id);
}

export async function checkIn(id) {
  return api('/bookings/' + id + '/checkin', {
    method: 'PATCH'
  });
}

export async function checkInByCode(code) {
  return api('/bookings/checkin', {
    method: 'POST',
    body: { code: code }
  });
}
