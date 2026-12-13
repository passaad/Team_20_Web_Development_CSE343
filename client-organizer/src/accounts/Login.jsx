import React, { useState } from 'react';
import { signUp, logIn } from './accounts.js';
import { saveSession } from '../api.js';

export default function Login({ onLogin, onBack }) {
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitAuth() {
    setAuthError('');
    setBusy(true);

    try {
      let session;
      if (authMode === 'login') {
        session = await logIn(email, password);
      } else {
        session = await signUp(name, email, password);
      }

      if (session.user.role !== 'organizer') {
        setAuthError('This account is an attendee. Please use the attendee site.');
      } else {
        saveSession(session.token, session.user);
        onLogin(session.user);
      }
    } catch (error) {
      setAuthError(error.message);
    }

    setBusy(false);
  }

  function switchMode(mode) {
    setAuthMode(mode);
    setAuthError('');
  }

  function tabClass(mode) {
    if (authMode === mode) {
      return '';
    }
    return 'ghost';
  }

  let title = 'Sign up';
  if (authMode === 'login') {
    title = 'Log in';
  }

  let buttonText = 'Create Account';
  if (authMode === 'login') {
    buttonText = 'Log In';
  }
  if (busy) {
    buttonText = 'Please wait...';
  }

  return (
    <div className="login-page">
      <div className="card login-card">
        {onBack && (
          <button className="ghost back-link-button" onClick={onBack}>&#8592; Back</button>
        )}
        <h2>{title}</h2>

        <div className="row auth-tabs">
          <button className={tabClass('login')} onClick={() => switchMode('login')}>Log In</button>
          <button className={tabClass('signup')} onClick={() => switchMode('signup')}>Sign Up</button>
        </div>

        {authMode === 'signup' && (
          <div>
            <label>Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
          </div>
        )}

        <label>Email</label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />

        <label>Password</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" />

        {authError !== '' && <p className="error">{authError}</p>}

        <button onClick={submitAuth} disabled={busy}>{buttonText}</button>
      </div>
    </div>
  );
}
