import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate, EventImage, RatingText } from './shared.jsx';
import TicketList from '../bookings/TicketList.jsx';
import Feedback from '../feedback/Feedback.jsx';

export default function EventDetail({ eventId, notice, version, onBack, user, onNeedLogin }) {
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');

  useEffect(function () {
    let active = true;

    async function loadEvent() {
      try {
        const item = await api('/events/' + eventId);
        if (active) {
          setEvent(item);
          setError('');
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      }
    }

    loadEvent();
    return function stop() {
      active = false;
    };
  }, [eventId, version]);

  if (error !== '') {
    return (
      <div className="card">
        <button className="ghost detail-back" onClick={onBack}>&#8592; Back</button>
        <p className="error">{error}</p>
      </div>
    );
  }

  if (event === null) {
    return (
      <div className="card">
        <button className="ghost detail-back" onClick={onBack}>&#8592; Back</button>
        <p className="muted">Loading event...</p>
      </div>
    );
  }

  return (
    <div className="card">
      <button className="ghost detail-back" onClick={onBack}>&#8592; Back</button>
      <div className="detail-content">
        <div className="detail-grid">
          <div className="detail-main">
            <EventImage event={event} />
            <h2 className="event-title">{event.title}</h2>
            <div className="event-meta">
              <p className="muted meta-line">
                <span>{event.category}</span>
                <span className="meta-sep">•</span>
                <span>{formatDate(event.startsAt)}</span>
                <span className="meta-sep">•</span>
                <span>{event.venue}</span>
              </p>
              <p className="muted meta-line">Organizer: {event.organizerName}</p>
              <p className="meta-line"><RatingText rating={event.rating} /></p>
            </div>
            {event.status === 'Cancelled' && (
              <p><span className="badge red">This event was cancelled.</span></p>
            )}
            <p className="event-description">{event.description}</p>
          </div>

          <div className="detail-side">
            {user && <TicketList event={event} notice={notice} />}
            {!user && (
              <div className="card login-prompt">
                <h3>Tickets</h3>
                <p className="muted">Log in to choose tickets and book this event.</p>
                <button onClick={onNeedLogin}>Log In</button>
              </div>
            )}
          </div>
        </div>

        {user && (
          <div className="detail-sections">
            <Feedback event={event} notice={notice} version={version} />
          </div>
        )}
        {!user && (
          <p className="muted">Log in to read and write comments.</p>
        )}
      </div>
    </div>
  );
}
