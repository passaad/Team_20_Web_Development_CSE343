import { api } from '../api.js';

export async function bookTicket(eventId, ticketId, quantity) {
  return api('/bookings', {
    method: 'POST',
    body: {
      eventId: eventId,
      ticketId: ticketId,
      quantity: quantity
    }
  });
}

export async function cancelBooking(id) {
  return api('/bookings/' + id + '/cancel', {
    method: 'PATCH'
  });
}

export async function myBookings() {
  return api('/bookings/mine');
}
