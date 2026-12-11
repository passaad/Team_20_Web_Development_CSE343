export function remaining(ticket) {
  return ticket.quantity - ticket.sold;
}

export function eventTotals(event) {
  let quantity = 0;
  let sold = 0;

  for (let i = 0; i < event.tickets.length; i++) {
    const ticket = event.tickets[i];
    quantity = quantity + ticket.quantity;
    sold = sold + ticket.sold;
  }

  return {
    quantity: quantity,
    sold: sold,
    remaining: quantity - sold
  };
}
