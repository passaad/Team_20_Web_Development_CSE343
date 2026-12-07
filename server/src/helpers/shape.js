function ticketJson(ticket) {
  return {
    id: ticket._id.toString(),
    name: ticket.name,
    price: ticket.price,
    quantity: ticket.quantity,
    sold: ticket.sold,
    remaining: ticket.quantity - ticket.sold
  };
}

function eventJson(event) {
  const tickets = [];
  let capacity = 0;
  let sold = 0;
  let revenue = 0;

  for (let i = 0; i < event.tickets.length; i++) {
    const ticket = event.tickets[i];
    tickets.push(ticketJson(ticket));
    capacity = capacity + ticket.quantity;
    sold = sold + ticket.sold;
    revenue = revenue + (ticket.price * ticket.sold);
  }

  return {
    id: event._id.toString(),
    organizerId: event.organizerId.toString(),
    organizerName: event.organizerName,
    organizerEmail: event.organizerEmail,
    title: event.title,
    description: event.description,
    category: event.category,
    startsAt: new Date(event.startsAt).toISOString().slice(0, 16),
    venue: event.venue,
    imageUrl: event.imageUrl,
    status: event.status,
    tickets: tickets,
    capacity: capacity,
    sold: sold,
    remaining: capacity - sold,
    revenue: revenue
  };
}

function bookingJson(booking) {
  return {
    id: booking._id.toString(),
    eventId: booking.eventId.toString(),
    ticketId: booking.ticketId.toString(),
    ticketName: booking.ticketName,
    eventTitle: booking.eventTitle,
    attendeeEmail: booking.attendeeEmail,
    attendeeName: booking.attendeeName,
    quantity: booking.quantity,
    total: booking.total,
    code: booking.code,
    qrDataUrl: booking.qrDataUrl,
    status: booking.status,
    checkedIn: booking.checkedIn,
    checkedInAt: booking.checkedInAt,
    createdAt: booking.createdAt
  };
}

module.exports = { ticketJson, eventJson, bookingJson };
