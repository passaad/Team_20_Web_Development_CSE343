import React, { useEffect, useState } from 'react';
import { eventTotals } from '../browse/data.js';
import { cancelEvent, myEvents } from './eventsApi.js';

function money(value) {
  return '$' + value.toFixed(2);
}

function formatDate(value) {
  return String(value || '').replace('T', ' ');
}

function EventImage({ event }) {
  if (event.imageUrl) {
    return <img className="event-image" src={event.imageUrl} alt={event.title} />;
  }
  return <div className="event-image fallback">No image</div>;
}

export default function Dashboard({ user, notice, version, onCreate, onEdit, onOpenBookings }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(function () {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const list = await myEvents();
        if (active) {
          setEvents(list);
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

  async function cancel(id) {
    if (window.confirm('Cancel this event?') === false) {
      return;
    }
    try {
      await cancelEvent(id);
      notice('Event cancelled.');
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  const eventItems = [];
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const totals = eventTotals(event);

    let badge = null;
    if (event.status === 'Cancelled') {
      badge = <span className="badge red">{event.status}</span>;
    } else {
      badge = <span className="badge green">{event.status}</span>;
    }

    const ticketLines = [];
    for (let j = 0; j < event.tickets.length; j++) {
      const ticket = event.tickets[j];
      ticketLines.push(
        <div className="muted" key={ticket.id}>
          {ticket.name}: {ticket.sold} / {ticket.quantity} sold ({money(ticket.price)})
        </div>
      );
    }

    let editButtons = null;
    if (event.status !== 'Cancelled') {
      editButtons = (
        <div className="secondary-actions">
          <button className="ghost" onClick={() => onEdit(event)}>Edit event</button>
          <button className="ghost" onClick={() => cancel(event.id)}>Cancel event</button>
        </div>
      );
    }

    eventItems.push(
      <div className="item organizer-card" key={event.id}>
        <EventImage event={event} />
        <div className="organizer-card-body">
          <h3>{event.title}</h3>
          {badge}
          <div className="muted">{event.category} - {formatDate(event.startsAt)} - {event.venue}</div>
          {ticketLines}
          <div>Total: {totals.sold} / {totals.quantity} sold</div>
        </div>
        <div className="organizer-card-actions">
          <button onClick={() => onOpenBookings(event)}>View bookings</button>
          {editButtons}
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="page-heading">
        <h2>My Events</h2>
        <button className="button-primary" onClick={onCreate}>+ Create event</button>
      </div>

      <p className="muted">Logged in as {user.email}</p>
      {loading && <p className="muted">Loading events...</p>}
      {error !== '' && <p className="error">{error}</p>}
      {loading === false && events.length === 0 && <p className="muted">You have no events yet. Create one above.</p>}
      {eventItems.length > 0 && <div className="event-grid">{eventItems}</div>}
    </div>
  );
}
