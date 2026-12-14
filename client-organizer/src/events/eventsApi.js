import { api } from '../api.js';

function cleanTickets(rows) {
  const clean = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = String(row.name || '').trim();
    if (name === '') {
      continue;
    }

    const price = Number(row.price);
    const quantity = Number(row.quantity);
    if (Number.isFinite(price) === false || price < 0) {
      throw new Error('Each ticket needs a price of 0 or more.');
    }
    if (Number.isInteger(quantity) === false || quantity < 1) {
      throw new Error('Each ticket needs a whole number of seats.');
    }

    clean.push({
      id: row.id,
      name: name,
      price: price,
      quantity: quantity
    });
  }

  if (clean.length === 0) {
    throw new Error('Add at least one ticket type.');
  }
  return clean;
}

function eventBody(form) {
  return {
    title: String(form.title || '').trim(),
    description: String(form.description || '').trim(),
    category: form.category,
    startsAt: form.startsAt,
    venue: String(form.venue || '').trim(),
    imageUrl: String(form.imageUrl || '').trim(),
    tickets: cleanTickets(form.tickets)
  };
}

export async function myEvents() {
  return api('/events?mine=true');
}

export async function createEvent(form) {
  return api('/events', {
    method: 'POST',
    body: eventBody(form)
  });
}

export async function updateEvent(id, form) {
  return api('/events/' + id, {
    method: 'PUT',
    body: eventBody(form)
  });
}

export async function cancelEvent(id) {
  return api('/events/' + id + '/cancel', {
    method: 'POST'
  });
}
