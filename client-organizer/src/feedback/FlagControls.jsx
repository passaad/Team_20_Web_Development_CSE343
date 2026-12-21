import React, { useEffect, useState } from 'react';
import { flagsFor, flagGuest } from './flagsApi.js';

export default function FlagControls({ booking, notice }) {
  const [flagging, setFlagging] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flags, setFlags] = useState([]);

  useEffect(function () {
    let active = true;

    async function load() {
      try {
        const list = await flagsFor(booking.eventId, booking.attendeeEmail);
        if (active) {
          setFlags(list);
        }
      } catch (error) {
        if (active) {
          setFlags([]);
        }
      }
    }

    load();
    return function stop() {
      active = false;
    };
  }, [booking.eventId, booking.attendeeEmail]);

  function startFlag() {
    setFlagging(true);
    setFlagReason('');
    notice('');
  }

  async function submitFlag() {
    try {
      await flagGuest(booking, flagReason);
      const list = await flagsFor(booking.eventId, booking.attendeeEmail);
      setFlags(list);
      setFlagging(false);
      setFlagReason('');
      notice('Guest flagged.');
    } catch (error) {
      notice(error.message, 'error');
    }
  }

  const rows = [];
  for (let i = 0; i < flags.length; i++) {
    const flag = flags[i];
    rows.push(
      <div className="muted" key={flag.id}>Flag: {flag.reason} ({flag.date})</div>
    );
  }

  let action = null;
  if (flagging === false) {
    action = <button className="ghost" onClick={startFlag}>Flag guest</button>;
  }

  let flagText = flags.length + ' flags';
  if (flags.length === 1) {
    flagText = '1 flag';
  }

  let form = null;
  if (flagging) {
    form = (
      <div className="flag-form">
        <textarea value={flagReason} onChange={e => setFlagReason(e.target.value)}
          placeholder="Why flag this guest?" />
        <button onClick={submitFlag}>Submit flag</button>
        <button className="ghost" onClick={() => { setFlagging(false); setFlagReason(''); }}>Discard</button>
      </div>
    );
  }

  return (
    <div className="flag-controls">
      <div className="muted">{flagText}</div>
      {rows}
      {action}
      {form}
    </div>
  );
}
