let API_URL = '/api';
if (import.meta.env.VITE_API_URL) {
  API_URL = import.meta.env.VITE_API_URL;
}

export function getToken() {
  const token = localStorage.getItem('token');
  if (token) {
    return token;
  }
  return '';
}

export function saveSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function loadSession() {
  const token = localStorage.getItem('token');
  const text = localStorage.getItem('user');
  if (!token || !text) {
    return null;
  }
  try {
    const user = JSON.parse(text);
    return { token: token, user: user };
  } catch (error) {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export async function api(path, options) {
  const settings = options || {};
  const headers = {
    'Content-Type': 'application/json'
  };

  const token = getToken();
  if (token !== '') {
    headers.Authorization = 'Bearer ' + token;
  }

  let method = 'GET';
  if (settings.method) {
    method = settings.method;
  }

  let body;
  if (settings.body) {
    body = JSON.stringify(settings.body);
  }

  const response = await fetch(API_URL + path, {
    method: method,
    headers: headers,
    body: body
  });

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (response.ok === false) {
    let message = 'Something went wrong.';
    if (data !== null && data.message) {
      message = data.message;
    }
    throw new Error(message);
  }

  return data;
}
