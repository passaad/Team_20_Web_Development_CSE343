import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { bookingsFor, eventById, checkIn, checkInByCode } from './bookingsApi.js';
import FlagControls from '../feedback/FlagControls.jsx';

function statusText(booking) {
  if (booking.status === 'Cancelled') {
    return 'Cancelled';
  }
  if (booking.checkedIn) {
    return 'Checked In';
  }
  return 'Confirmed';
}

function StatusBadge({ booking }) {
  let className = 'badge green';
  if (booking.status === 'Cancelled') {
    className = 'badge red';
  } else if (booking.checkedIn) {
    className = 'badge gray';
  }
  return <span className={className}>{statusText(booking)}</span>;
}

export default function Guests({ eventId, notice, version, onBack }) {
  const [event, setEvent] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const scanHandledRef = useRef(false);

  useEffect(function () {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const selected = await eventById(eventId);
        const list = await bookingsFor(eventId);
        if (active) {
          setEvent(selected);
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
  }, [eventId, version]);

  async function doCheckIn(id) {
    try {
      await checkIn(id);
      const list = await bookingsFor(eventId);
      setBookings(list);
      notice('Guest checked in.');
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  async function checkInWithCode(ticketCode) {
    try {
      await checkInByCode(ticketCode.trim());
      setCode('');
      const list = await bookingsFor(eventId);
      setBookings(list);
      notice('Ticket checked in by QR code.');
    } catch (requestError) {
      notice(requestError.message, 'error');
    }
  }

  async function scanCode() {
    if (code.trim() === '') {
      notice('Please enter a ticket code.', 'error');
      return;
    }
    await checkInWithCode(code);
  }

  async function stopCamera() {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (scanner === null) {
      return;
    }

    try {
      await scanner.stop();
      scanner.clear();
    } catch (error) {
    }
  }

  async function handleScan(decodedText) {
    if (scanHandledRef.current === true) {
      return;
    }
    scanHandledRef.current = true;

    await stopCamera();
    setScanning(false);
    await checkInWithCode(decodedText);
  }

  useEffect(function () {
    if (scanning === false) {
      return;
    }

    scanHandledRef.current = false;
    let active = true;

    async function startCamera() {
      try {
        const scanner = new Html5Qrcode('qr-reader');
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: 240 },
          function onScan(decodedText) {
            handleScan(decodedText);
          },
          function onScanError() {
          }
        );
      } catch (startError) {
        if (active) {
          setCameraError('Camera not available. Check the permission and try again.');
          setScanning(false);
        }
      }
    }

    startCamera();

    return function stop() {
      active = false;
      stopCamera();
    };
  }, [scanning]);

  function toggleScanning() {
    setCameraError('');
    if (scanning) {
      setScanning(false);
    } else {
      setScanning(true);
    }
  }

  let scanButtonText = 'Scan with camera';
  if (scanning) {
    scanButtonText = 'Stop camera';
  }

  let checkedInCount = 0;
  const rows = [];
  for (let i = 0; i < bookings.length; i++) {
    const booking = bookings[i];

    if (booking.checkedIn) {
      checkedInCount = checkedInCount + 1;
    }

    let cardClass = 'item guest-card';
    if (booking.checkedIn) {
      cardClass = 'item guest-card checked-in';
    }

    rows.push(
      <div className={cardClass} key={booking.id}>
        <div className="guest-card-head">
          <b>{booking.attendeeName}</b>
          <StatusBadge booking={booking} />
        </div>
        <div className="muted guest-email">{booking.attendeeEmail}</div>
        <div className="guest-ticket">{booking.quantity} x {booking.ticketName}</div>
        <div className="guest-code">{booking.code}</div>
        <FlagControls booking={booking} notice={notice} />
      </div>
    );
  }

  if (loading && event === null) {
    return (
      <div className="card">
        <button className="ghost page-back" onClick={onBack}>&#8592; Back</button>
        <p className="muted">Loading guests...</p>
      </div>
    );
  }

  if (error !== '') {
    return (
      <div className="card">
        <button className="ghost page-back" onClick={onBack}>&#8592; Back</button>
        <p className="error">{error}</p>
      </div>
    );
  }

  if (event === null) {
    return null;
  }

  return (
    <div className="card guests-page">
      <button className="ghost page-back" onClick={onBack}>&#8592; Back</button>
      <h2>{event.title} - Bookings</h2>

      <div className="card checkin-panel">
        <h3>Check in guest</h3>
        <p className="muted">Type or paste the code shown under the attendee's QR ticket.</p>
        <div className="checkin-row">
          <input value={code} onChange={e => setCode(e.target.value)} placeholder="TKT-XXXXXXXX" />
          <button onClick={scanCode}>Check in by QR</button>
          <button className="ghost" onClick={toggleScanning}>{scanButtonText}</button>
        </div>

        {scanning && (
          <div className="qr-reader-wrap">
            <div id="qr-reader" className="qr-reader"></div>
            <p className="muted">Point the camera at the QR code on the guest's ticket.</p>
          </div>
        )}
        {cameraError !== '' && <p className="muted">{cameraError}</p>}
      </div>

      {bookings.length === 0 && <p className="muted">No guests yet.</p>}
      {bookings.length > 0 && (
        <p className="muted guest-summary">{checkedInCount} of {bookings.length} checked in</p>
      )}
      {rows.length > 0 && <div className="guests-grid">{rows}</div>}
    </div>
  );
}
