function requireText(value, message) {
  if (typeof value !== 'string') {
    throw new Error(message);
  }
  const text = value.trim();
  if (text === '') {
    throw new Error(message);
  }
  return text;
}

function requireEmail(value) {
  const email = requireText(value, 'Please enter a valid email.');
  if (email.includes('@') === false) {
    throw new Error('Please enter a valid email.');
  }
  return email.toLowerCase();
}

function requirePassword(value) {
  if (typeof value !== 'string' || value.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  return value;
}

function requireRole(value) {
  if (value !== 'attendee' && value !== 'organizer') {
    throw new Error('Role must be attendee or organizer.');
  }
  return value;
}

function requireNumber(value, message) {
  const number = Number(value);
  if (Number.isFinite(number) === false) {
    throw new Error(message);
  }
  return number;
}

function requireWholeNumber(value, message) {
  const number = requireNumber(value, message);
  if (Number.isInteger(number) === false) {
    throw new Error(message);
  }
  return number;
}

function validateTicketRows(rows) {
  if (Array.isArray(rows) === false || rows.length === 0) {
    throw new Error('Add at least one ticket type.');
  }

  const clean = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = requireText(row.name, 'Each ticket needs a name.');
    const price = requireNumber(row.price, 'Each ticket needs a price of 0 or more.');
    const quantity = requireWholeNumber(row.quantity, 'Each ticket needs a whole number of seats.');

    if (price < 0) {
      throw new Error('Each ticket needs a price of 0 or more.');
    }
    if (quantity < 1) {
      throw new Error('Each ticket needs a whole number of seats.');
    }

    clean.push({
      id: row.id,
      name: name,
      price: price,
      quantity: quantity
    });
  }
  return clean;
}

module.exports = {
  requireText,
  requireEmail,
  requirePassword,
  requireRole,
  requireNumber,
  requireWholeNumber,
  validateTicketRows
};
