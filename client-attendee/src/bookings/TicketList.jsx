import React, { useState } from 'react';
import { remaining } from '../browse/data.js';
import { money } from '../browse/shared.jsx';
import { bookTicket } from './bookingsApi.js';

export default function TicketList({ event, notice }) {
  const [quantities, setQuantities] = useState({});
  const [checkout, setCheckout] = useState(null);
  const [busy, setBusy] = useState(false);

  function quantityFor(ticketId) {
    const value = quantities[ticketId];
    if (value === undefined || value === '') {
      return 1;
    }
    return Number(value);
  }

  function changeQuantity(ticketId, value) {
    const next = {};
    const keys = Object.keys(quantities);
    for (let i = 0; i < keys.length; i++) {
      next[keys[i]] = quantities[keys[i]];
    }
    next[ticketId] = value;
    setQuantities(next);
  }

  function startCheckout(ticket) {
    const quantity = quantityFor(ticket.id);
    const max = Math.min(remaining(ticket), 10);

    if (Number.isInteger(quantity) === false || quantity < 1) {
      notice('Choose a whole number of tickets.', 'error');
      return;
    }
    if (quantity > max) {
      notice('You can book between 1 and ' + max + '.', 'error');
      return;
    }

    notice('');
    setCheckout({
      ticketId: ticket.id,
      ticketName: ticket.name,
      quantity: quantity,
      total: ticket.price * quantity
    });
  }

  async function pay() {
    setBusy(true);
    try {
      const booking = await bookTicket(event.id, checkout.ticketId, checkout.quantity);
      setCheckout(null);
      setQuantities({});
      notice('Booking confirmed. Code ' + booking.code + ' - total ' + money(booking.total));
    } catch (error) {
      notice(error.message, 'error');
    }
    setBusy(false);
  }

  const rows = [];
  for (let i = 0; i < event.tickets.length; i++) {
    const ticket = event.tickets[i];
    const left = remaining(ticket);

    let control = null;
    if (left === 0) {
      control = <span className="badge gray">Sold out</span>;
    } else if (event.status === 'Cancelled') {
      control = <span className="badge red">Booking closed</span>;
    } else {
      control = (
        <span>
          {'  '}Qty
          <input
            className="small"
            type="number"
            min="1"
            max={Math.min(left, 10)}
            value={quantityFor(ticket.id)}
            onChange={e => changeQuantity(ticket.id, e.target.value)}
          />
          <button onClick={() => startCheckout(ticket)}>Book</button>
        </span>
      );
    }

    rows.push(
      <div className="item ticket-row" key={ticket.id}>
        <div className="ticket-left">
          <div className="ticket-name-price">
            <b>{ticket.name}</b>
            <span className="ticket-price">{money(ticket.price)}</span>
          </div>
          <div className="ticket-seats">{left} of {ticket.quantity} left</div>
        </div>
        <div className="ticket-right">{control}</div>
      </div>
    );
  }

  return (
    <div className="ticket-panel">
      <h3>Tickets</h3>
      {rows}

      {checkout !== null && (
        <div className="card">
          <h3>Checkout</h3>
          <p><b>{event.title}</b></p>
          <p>{checkout.quantity} x {checkout.ticketName} - {money(checkout.total)}</p>
          <p className="muted">No real payment is taken in this demo.</p>
          <button onClick={pay} disabled={busy}>
            {busy ? 'Please wait...' : 'Pay ' + money(checkout.total)}
          </button>
          <button className="ghost" onClick={() => setCheckout(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
