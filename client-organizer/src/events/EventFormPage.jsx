import React, { useEffect, useState } from 'react';
import { myEvents, createEvent, updateEvent } from './eventsApi.js';

const CATEGORIES = ['Music', 'Tech', 'Sports', 'Arts', 'Food', 'Other'];

function emptyForm() {
  return {
    title: '',
    description: '',
    category: 'Music',
    startsAt: '',
    venue: '',
    imageUrl: '',
    tickets: [{ name: 'General', price: '20', quantity: '50', sold: 0 }]
  };
}

export default function EventFormPage({ mode, eventId, notice, onDone }) {
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(function () {
    if (mode !== 'edit') {
      return;
    }

    let active = true;

    async function load() {
      try {
        const list = await myEvents();
        if (active === false) {
          return;
        }

        let found = null;
        for (let i = 0; i < list.length; i++) {
          if (list[i].id === eventId) {
            found = list[i];
          }
        }

        if (found === null) {
          setNotFound(true);
        } else {
          const tickets = [];
          for (let i = 0; i < found.tickets.length; i++) {
            const ticket = found.tickets[i];
            tickets.push({
              id: ticket.id,
              name: ticket.name,
              price: String(ticket.price),
              quantity: String(ticket.quantity),
              sold: ticket.sold
            });
          }

          setForm({
            title: found.title,
            description: found.description,
            category: found.category,
            startsAt: found.startsAt,
            venue: found.venue,
            imageUrl: found.imageUrl,
            tickets: tickets
          });
          setEditingId(found.id);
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
  }, [mode, eventId]);

  function change(event) {
    const next = {};
    const keys = Object.keys(form);
    for (let i = 0; i < keys.length; i++) {
      next[keys[i]] = form[keys[i]];
    }
    next[event.target.name] = event.target.value;
    setForm(next);
  }

  function changeTicket(index, key, value) {
    const tickets = [];
    for (let i = 0; i < form.tickets.length; i++) {
      let ticket = form.tickets[i];
      if (i === index) {
        ticket = Object.assign({}, ticket);
        ticket[key] = value;
      }
      tickets.push(ticket);
    }
    setForm(Object.assign({}, form, { tickets: tickets }));
  }

  function addTicket() {
    const tickets = [];
    for (let i = 0; i < form.tickets.length; i++) {
      tickets.push(form.tickets[i]);
    }
    tickets.push({ name: '', price: '', quantity: '', sold: 0 });
    setForm(Object.assign({}, form, { tickets: tickets }));
  }

  function removeTicket(index) {
    const ticket = form.tickets[index];
    if (ticket.sold > 0) {
      notice('Cannot remove "' + ticket.name + '" because tickets are already sold.', 'error');
      return;
    }

    const tickets = [];
    for (let i = 0; i < form.tickets.length; i++) {
      if (i !== index) {
        tickets.push(form.tickets[i]);
      }
    }
    setForm(Object.assign({}, form, { tickets: tickets }));
  }

  async function save() {
    if (form.title.trim() === '') {
      notice('Please enter a title.', 'error');
      return;
    }
    if (form.startsAt === '') {
      notice('Please choose a date and time.', 'error');
      return;
    }
    if (form.venue.trim() === '') {
      notice('Please enter a venue.', 'error');
      return;
    }

    try {
      if (editingId !== null) {
        await updateEvent(editingId, form);
        notice('Event saved.');
      } else {
        await createEvent(form);
        notice('Event created.');
      }
      onDone();
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  function discard() {
    onDone();
  }

  const categoryOptions = [];
  for (let i = 0; i < CATEGORIES.length; i++) {
    categoryOptions.push(<option key={CATEGORIES[i]}>{CATEGORIES[i]}</option>);
  }

  const ticketRows = [];
  for (let i = 0; i < form.tickets.length; i++) {
    const ticket = form.tickets[i];
    let soldNote = null;
    if (ticket.sold > 0) {
      soldNote = <div className="muted">{ticket.sold} sold</div>;
    }

    ticketRows.push(
      <div className="row ticket-row" key={i}>
        <div className="grow">
          <label>Name</label>
          <input value={ticket.name} onChange={e => changeTicket(i, 'name', e.target.value)} />
        </div>
        <div>
          <label>Price ($)</label>
          <input type="number" min="0" step="0.01" value={ticket.price}
            onChange={e => changeTicket(i, 'price', e.target.value)} />
        </div>
        <div>
          <label>Quantity</label>
          <input type="number" min="1" value={ticket.quantity}
            onChange={e => changeTicket(i, 'quantity', e.target.value)} />
          {soldNote}
        </div>
        <button className="ghost" onClick={() => removeTicket(i)}>Remove</button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card form-page">
        <a href="#/" className="back-link">&#8592; Back to dashboard</a>
        <p className="muted">Loading event...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="card form-page">
        <a href="#/" className="back-link">&#8592; Back to dashboard</a>
        <h2>Edit event</h2>
        <p className="muted">That event was not found. <a href="#/">Go to dashboard</a></p>
      </div>
    );
  }

  let formTitle = 'Create event';
  let saveText = 'Create event';
  if (editingId !== null) {
    formTitle = 'Edit event';
    saveText = 'Save changes';
  }

  let discardButton = null;
  if (editingId !== null) {
    discardButton = <button className="ghost" onClick={discard}>Discard changes</button>;
  }

  return (
    <div className="card form-page">
      <a href="#/" className="back-link">&#8592; Back to dashboard</a>
      <h2>{formTitle}</h2>
      {editingId !== null && <p className="muted">{form.title}</p>}
      {error !== '' && <p className="error">{error}</p>}

      <div className="row form-row">
        <div className="field grow">
          <label>Title</label>
          <input name="title" value={form.title} onChange={change} placeholder="e.g. Spring Music Festival" />
        </div>
        <div className="field">
          <label>Category</label>
          <select name="category" value={form.category} onChange={change}>
            {categoryOptions}
          </select>
        </div>
      </div>

      <div className="row form-row">
        <div className="field">
          <label>Date and time</label>
          <input name="startsAt" type="datetime-local" value={form.startsAt} onChange={change} />
        </div>
        <div className="field grow">
          <label>Venue</label>
          <input name="venue" value={form.venue} onChange={change} placeholder="e.g. Central Park" />
        </div>
      </div>

      <div className="field">
        <label>Image URL (optional)</label>
        <input name="imageUrl" value={form.imageUrl} onChange={change} placeholder="https://..." />
      </div>

      <div className="field">
        <label>Description</label>
        <textarea name="description" value={form.description} onChange={change} placeholder="What is the event about?" />
      </div>

      <div className="form-section">
        <h3>Ticket Types</h3>
        {ticketRows}
        <button className="ghost" onClick={addTicket}>+ Add ticket type</button>
      </div>

      <div className="row actions">
        <button onClick={save}>{saveText}</button>
        {discardButton}
      </div>
    </div>
  );
}
