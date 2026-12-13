import React, { useEffect, useState } from 'react';
import Login from './accounts/Login.jsx';
import EventList from './browse/EventList.jsx';
import EventDetail from './browse/EventDetail.jsx';
import MyBookings from './bookings/MyBookings.jsx';
import Account from './accounts/Account.jsx';
import { clearSession, loadSession, api } from './api.js';
import './style.css';

export default function App() {
  const [user, setUser] = useState(function () {
    const saved = loadSession();
    if (saved === null) {
      return null;
    }
    if (saved.user.role !== 'attendee') {
      clearSession();
      return null;
    }
    return saved.user;
  });
  const [screen, setScreen] = useState('events');
  const [selectedId, setSelectedId] = useState(null);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState('info');
  const [loginMode, setLoginMode] = useState('login');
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
    setScreen('events');
  }

  function logout() {
    clearSession();
    setUser(null);
    setMsg('');
    setScreen('events');
  }

  function openLogin(mode) {
    setLoginMode(mode);
    setMsg('');
    setScreen('login');
  }

  function openEvent(event) {
    setSelectedId(event.id);
    setMsg('');
    setScreen('event');
  }

  let messageClass = 'msg';
  if (msgKind === 'error') {
    messageClass = 'msg error';
  }

  return (
    <div className="wrap">
      <header>
        <h1>Event Tickets</h1>
        <div className="nav">
          <button className={screen === 'events' ? 'nav-link active' : 'nav-link'} onClick={() => setScreen('events')}>Events</button>
          {user && (
            <button className={screen === 'myBookings' ? 'nav-link active' : 'nav-link'} onClick={() => setScreen('myBookings')}>My Bookings</button>
          )}
          {user && (
            <button className={screen === 'account' ? 'nav-link active' : 'nav-link'} onClick={() => setScreen('account')}>My Account</button>
          )}
          {user && (
            <span className="muted balance-pill">Hi, {user.name} - Balance: {user.balance || 0}</span>
          )}
          {!user && (
            <button className="nav-link" onClick={() => openLogin('login')}>Log In</button>
          )}
          {!user && (
            <button className="nav-link" onClick={() => openLogin('signup')}>Sign Up</button>
          )}
          {user && (
            <button className="nav-link" onClick={logout}>Log Out</button>
          )}
        </div>
      </header>

      {msg !== '' && (
        <div className={messageClass}>
          <span>{msg}</span>
          <button className="msg-close" onClick={() => setMsg('')}>×</button>
        </div>
      )}

      {screen === 'login' && (
        <Login key={loginMode} initialMode={loginMode} onLogin={login} />
      )}

      {screen === 'events' && <EventList onOpen={openEvent} version={version} />}

      {screen === 'event' && (
        <EventDetail
          eventId={selectedId}
          notice={notice}
          version={version}
          user={user}
          onNeedLogin={() => openLogin('login')}
          onBack={() => setScreen('events')}
        />
      )}

      {user && screen === 'myBookings' && <MyBookings user={user} notice={notice} version={version} />}

      {user && screen === 'account' && <Account notice={notice} onUserChange={setUser} />}
    </div>
  );
}
