import React, { useEffect, useState } from 'react';
import { money } from '../browse/shared.jsx';
import { cancelBooking, myBookings } from './bookingsApi.js';

function StatusBadge({ booking }) {
  if (booking.status === 'Cancelled') {
    return <span className="badge red">Cancelled</span>;
  }
  if (booking.checkedIn) {
    return <span className="badge gray">Checked In</span>;
  }
  return <span className="badge green">Confirmed</span>;
}

export default function MyBookings({ user, notice, version }) {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(function () {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const list = await myBookings();
        if (active) {
          setBookings(list);
          setError('');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      }
      if (active) {
        setLoading(false);
      }
    }

    load();
    return function stop() {
      active = false;
    };
  }, [version]);

  async function cancelMyBooking(id) {
    if (window.confirm('Cancel this booking and return the seats?') === false) {
      return;
    }
    try {
      await cancelBooking(id);
      notice('Booking cancelled. Seats returned.');
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  const items = [];
  for (let i = 0; i < bookings.length; i++) {
    const booking = bookings[i];

    items.push(
      <div className="item" key={booking.id}>
        <b>{booking.eventTitle}</b> - {booking.quantity} x {booking.ticketName} - {money(booking.total)}
        <div className="muted">{booking.code} <StatusBadge booking={booking} /></div>
        {booking.status === 'Confirmed' && booking.qrDataUrl !== '' && (
          <div className="qr-ticket">
            <img src={booking.qrDataUrl} alt={'QR ticket ' + booking.code} />
            <div className="muted">Show this QR code to the organizer at the door.</div>
          </div>
        )}
        {booking.status === 'Confirmed' && (
          <button onClick={() => cancelMyBooking(booking.id)}>Cancel booking</button>
        )}
      </div>
    );
  }

  const groups = [];
  for (let i = 0; i < items.length; i += 3) {
    const group = [];
    for (let j = i; j < Math.min(i + 3, items.length); j++) {
      group.push(items[j]);
    }
    groups.push(
      <div className="event-grid bookings-grid" key={i}>
        {group}
      </div>
    );
  }

  return (
    <div className="card">
      <h2>My Bookings</h2>
      <p className="muted">Logged in as {user.email}</p>
      {loading && <p className="muted">Loading bookings...</p>}
      {error !== '' && <p className="error">{error}</p>}
      {loading === false && bookings.length === 0 && <p className="muted">No bookings yet.</p>}

      {groups}
    </div>
  );
}
