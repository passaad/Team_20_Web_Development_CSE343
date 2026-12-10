import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Account({ notice, onUserChange }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [transactions, setTransactions] = useState([]);

  async function loadTransactions() {
    try {
      const list = await api('/auth/transactions');
      setTransactions(list);
    } catch (requestError) {
    }
  }

  useEffect(function () {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const data = await api('/auth/me');
        if (active) {
          setUser(data.user);
          setError('');
          if (onUserChange) {
            onUserChange(data.user);
          }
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
    loadTransactions();
    return function stop() {
      active = false;
    };
  }, []);

  async function addMoney() {
    setBusy(true);
    try {
      const data = await api('/auth/add-money', {
        method: 'POST',
        body: { amount: Number(amount) }
      });
      if (notice) {
        notice('Money added. New balance: ' + data.user.balance);
      }
      setUser(data.user);
      if (onUserChange) {
        onUserChange(data.user);
      }
      await loadTransactions();
    } catch (requestError) {
      if (notice) {
        notice(requestError.message, 'error');
      }
    }
    setBusy(false);
  }

  const transactionItems = [];
  for (let i = 0; i < transactions.length; i++) {
    const transaction = transactions[i];

    let amountClass = 'transaction-amount positive';
    let amountText = '+' + transaction.amount;
    if (transaction.amount < 0) {
      amountClass = 'transaction-amount negative';
      amountText = String(transaction.amount);
    }

    transactionItems.push(
      <div className="transaction-row" key={transaction.id}>
        <div className="transaction-main">
          <b>{transaction.description}</b>
          <span className="muted">{new Date(transaction.date).toLocaleString()}</span>
        </div>
        <div className="transaction-side">
          <span className={amountClass}>{amountText}</span>
          <span className="muted">Balance: {transaction.balanceAfter}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>My Account</h2>
      {loading && <p className="muted">Loading account...</p>}
      {error !== '' && <p className="error">{error}</p>}
      {!loading && user !== null && (
        <div>
          <p>Logged in as {user.email}</p>
          <p>Balance: {user.balance}</p>
        </div>
      )}
      <label>Amount</label>
      <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="e.g. 25" />
      <button onClick={addMoney} disabled={busy}>
        {busy ? 'Please wait...' : 'Add money'}
      </button>

      <h3 className="history-heading">Balance history</h3>
      {transactions.length === 0 && <p className="muted">No balance changes yet.</p>}
      <div className="transaction-list">{transactionItems}</div>
    </div>
  );
}
