import React, { useEffect, useState } from 'react';
import Login from './accounts/Login.jsx';
import Landing from './accounts/Landing.jsx';
import Dashboard from './events/Dashboard.jsx';
import EventFormPage from './events/EventFormPage.jsx';
import Guests from './bookings/Guests.jsx';
import Account from './accounts/Account.jsx';
import { clearSession, loadSession, api } from './api.js';
import './style.css';

function readRoute() {
  const hash = window.location.hash;
  const clean = hash.replace(/^#\/?/, '');
  const parts = clean.split('/');

  if (parts[0] === 'create') {
    return { page: 'create', id: null };
  }
  if (parts[0] === 'edit') {
    return { page: 'edit', id: parts[1] || '' };
  }
  if (parts[0] === 'bookings') {
    return { page: 'bookings', id: parts[1] || '' };
  }
  if (parts[0] === 'account') {
    return { page: 'account', id: null };
  }
  return { page: 'dashboard', id: null };
}

export default function App() {
  const [user, setUser] = useState(function () {
    const saved = loadSession();
    if (saved === null) {
      return null;
    }
    if (saved.user.role !== 'organizer') {
      clearSession();
      return null;
    }
    return saved.user;
  });
  const [route, setRoute] = useState(readRoute);
  const [showLogin, setShowLogin] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState('info');
  const [version, setVersion] = useState(0);

  useEffect(function () {
    let active = true;

    async function loadCurrentUser() {
      try {
        const data = await api('/auth/me');
        if (active) {
          setUser(data.user);
        }
      } catch (requestError) {
      }
    }

    loadCurrentUser();
    return function stop() {
      active = false;
    };
  }, [version]);

  useEffect(function () {
    const timer = setInterval(function () {
      api('/auth/me')
        .then(function (data) {
          setUser(data.user);
        })
        .catch(function () {});
    }, 15000);
    return function stop() {
      clearInterval(timer);
    };
  }, []);

  useEffect(function () {
    function onHashChange() {
      setRoute(readRoute());
    }

    window.addEventListener('hashchange', onHashChange);
    return function stop() {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  useEffect(function () {
    if (msg === '') {
      return;
    }
    const timer = setTimeout(function () {
      setMsg('');
    }, 5000);
    return function stop() {
      clearTimeout(timer);
    };
  }, [msg]);

  function go(path) {
    window.location.hash = path;
  }

  function refresh() {
    setVersion(function (old) {
      return old + 1;
    });
  }

  function notice(text, kind) {
    let nextKind = 'info';
    if (kind === 'error') {
      nextKind = 'error';
    }
    setMsg(text);
    setMsgKind(nextKind);
    refresh();
  }

  function login(loggedIn) {
    setUser(loggedIn);
    setShowLogin(false);
    go('/');
  }

  function logout() {
    clearSession();
    setUser(null);
    setMsg('');
    setShowLogin(false);
    go('/');
  }

  let messageClass = 'msg';
  if (msgKind === 'error') {
    messageClass = 'msg error';
  }

  if (!user) {
    return (
      <div className="wrap">
        <h1>Event Tickets - Organizer</h1>

        {msg !== '' && (
          <div className={messageClass}>
            <span>{msg}</span>
            <button className="msg-close" onClick={() => setMsg('')}>×</button>
          </div>
        )}

        {showLogin === false && <Landing onSignIn={() => setShowLogin(true)} />}

        {showLogin && (
          <Login onLogin={login} onBack={() => setShowLogin(false)} />
        )}
      </div>
    );
  }

  return (
    <div className="wrap">
      <header>
        <h1>Event Tickets - Organizer</h1>
        <div className="nav">
          <button className={route.page === 'dashboard' ? 'nav-link active' : 'nav-link'} onClick={() => go('/')}>Dashboard</button>
          <button className={route.page === 'account' ? 'nav-link active' : 'nav-link'} onClick={() => go('/account')}>My Account</button>
          <span className="muted balance-pill">Hi, {user.name} - Balance: {user.balance || 0}</span>
          <button className="nav-link" onClick={logout}>Log Out</button>
        </div>
      </header>

      {msg !== '' && (
        <div className={messageClass}>
          <span>{msg}</span>
          <button className="msg-close" onClick={() => setMsg('')}>×</button>
        </div>
      )}

      {route.page === 'dashboard' && (
        <Dashboard
          user={user}
          notice={notice}
          version={version}
          onCreate={() => go('/create')}
          onEdit={(event) => go('/edit/' + event.id)}
          onOpenBookings={(event) => go('/bookings/' + event.id)}
        />
      )}

      {route.page === 'create' && (
        <EventFormPage mode="create" notice={notice} onDone={() => go('/')} />
      )}

      {route.page === 'edit' && (
        <EventFormPage mode="edit" eventId={route.id} notice={notice} onDone={() => go('/')} />
      )}

      {route.page === 'bookings' && (
        <Guests eventId={route.id} notice={notice} version={version} onBack={() => go('/')} />
      )}

      {route.page === 'account' && <Account notice={notice} onUserChange={setUser} />}
    </div>
  );
}
