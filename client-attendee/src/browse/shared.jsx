import React from 'react';

export const CATEGORIES = ['Music', 'Tech', 'Sports', 'Arts', 'Food', 'Other'];

export function money(value) {
  return '$' + value.toFixed(2);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatDate(value) {
  const text = String(value || '');
  const date = new Date(text);

  if (text === '' || isNaN(date.getTime())) {
    return text.replace('T', ' ');
  }

  const day = DAYS[date.getDay()];
  const month = MONTHS[date.getMonth()];
  const hours = date.getHours();

  let hour12 = hours % 12;
  if (hour12 === 0) {
    hour12 = 12;
  }

  let ampm = 'AM';
  if (hours >= 12) {
    ampm = 'PM';
  }

  let minutes = String(date.getMinutes());
  if (minutes.length === 1) {
    minutes = '0' + minutes;
  }

  return day + ' ' + date.getDate() + ' ' + month + ' ' + date.getFullYear() + ', ' + hour12 + ':' + minutes + ' ' + ampm;
}

export function EventImage({ event }) {
  if (event.imageUrl) {
    return <img className="event-image" src={event.imageUrl} alt={event.title} />;
  }
  return <div className="event-image fallback">No image</div>;
}

export function RatingText({ rating }) {
  if (rating.count === 0) return <span className="muted">No ratings yet</span>;
  return <span className="muted">★ {rating.average} ({rating.count} reviews)</span>;
}
