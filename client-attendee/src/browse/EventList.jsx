import React, { useEffect, useState } from 'react';
import { eventTotals } from './data.js';
import { api } from '../api.js';
import { CATEGORIES, formatDate, EventImage, RatingText, money } from './shared.jsx';

export default function EventList({ onOpen, version }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(function () {
    let active = true;

    async function loadEvents() {
      setLoading(true);

      const parts = [];
      if (search.trim() !== '') {
        parts.push('search=' + encodeURIComponent(search.trim()));
      }
      if (category !== '') {
        parts.push('category=' + encodeURIComponent(category));
      }
      if (date !== '') {
        parts.push('date=' + encodeURIComponent(date));
      }

      let path = '/events';
      if (parts.length > 0) {
        path = path + '?' + parts.join('&');
      }

      try {
        const list = await api(path);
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

    loadEvents();
    return function stop() {
      active = false;
    };
  }, [search, category, date, version]);

  function clearFilters() {
    setSearch('');
    setCategory('');
    setDate('');
  }

  const items = [];
  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const totals = eventTotals(event);

    let isAvailable = true;
    if (event.status === 'Cancelled') {
      isAvailable = false;
    } else if (totals.remaining === 0) {
      isAvailable = false;
    }

    let priceText = null;
    if (event.tickets.length > 0) {
      priceText = 'From ' + money(event.tickets[0].price);
    }

    items.push(
      <div className={event.status === 'Cancelled' ? 'item canceled' : 'item'} key={event.id}>
        <EventImage event={event} />
        <div className="event-card-body">
          <div className="event-date">{formatDate(event.startsAt)}</div>
          <h3>{event.title}</h3>
          <div className="muted">{event.venue}</div>
          <div><RatingText rating={event.rating} /></div>
          <div className="event-facts">
            {priceText !== null && <div className="event-price">{priceText}</div>}
            <div className="event-seats">Seats left: {totals.remaining}</div>
          </div>
          {event.status === 'Cancelled' && (
            <div className="event-status"><span className="badge red">Cancelled</span></div>
          )}
          {event.status !== 'Cancelled' && totals.remaining === 0 && (
            <div className="event-status"><span className="badge gray">Sold out</span></div>
          )}
        </div>
        <button
          className={isAvailable ? 'button-primary' : 'button-gray'}
          onClick={() => onOpen(event)}
        >
          {isAvailable ? 'View and book' : 'View details'}
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Find Events</h2>

      <div className="filters">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title or venue" />
        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map(item => <option key={item}>{item}</option>)}
        </select>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        <button className="ghost" onClick={clearFilters}>Clear filters</button>
      </div>

      {loading && <p className="muted">Loading events...</p>}
      {error !== '' && <p className="error">{error}</p>}
      {loading === false && error === '' && events.length === 0 && (
        <p className="muted">No events match your filters. Try clearing them.</p>
      )}

      {items.length > 0 && <div className="event-grid events-grid">{items}</div>}
    </div>
  );
}
