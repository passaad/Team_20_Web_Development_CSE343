import React from 'react';

function IconFrame({ children }) {
  return (
    <span className="landing-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </span>
  );
}

export default function Landing({ onSignIn }) {
  return (
    <div className="card landing-card">
      <h2>Run your events from one dashboard</h2>
      <p className="muted">
        This is the organizer side of the Event Ticketing platform. Create your events,
        watch the seats sell and welcome your guests at the door.
      </p>

      <ul className="landing-list">
        <li>
          <IconFrame>
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4" />
            <path d="M8 2v4" />
            <path d="M3 10h18" />
            <path d="M12 14v4" />
            <path d="M10 16h4" />
          </IconFrame>
          <span>Create and edit events with several ticket types</span>
        </li>

        <li>
          <IconFrame>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </IconFrame>
          <span>See every booking and the guest list of each event</span>
        </li>

        <li>
          <IconFrame>
            <rect x="3" y="3" width="5" height="5" rx="1" />
            <rect x="16" y="3" width="5" height="5" rx="1" />
            <rect x="3" y="16" width="5" height="5" rx="1" />
            <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
            <path d="M21 21v.01" />
            <path d="M12 7v3a2 2 0 0 1-2 2H7" />
            <path d="M3 12h.01" />
            <path d="M12 3h.01" />
            <path d="M12 16v.01" />
            <path d="M16 12h1" />
            <path d="M21 12v.01" />
            <path d="M12 21v-1" />
          </IconFrame>
          <span>Check guests in with their ticket code or the camera</span>
        </li>

        <li>
          <IconFrame>
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
            <line x1="4" y1="22" x2="4" y2="15" />
          </IconFrame>
          <span>Flag attendees and follow your balance history</span>
        </li>
      </ul>

      <button onClick={onSignIn}>Sign In</button>
    </div>
  );
}
