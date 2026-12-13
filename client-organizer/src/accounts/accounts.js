import { api } from '../api.js';

export async function signUp(name, email, password) {
  return api('/auth/register', {
    method: 'POST',
    body: {
      name: name,
      email: email,
      password: password,
      role: 'organizer'
    }
  });
}

export async function logIn(email, password) {
  return api('/auth/login', {
    method: 'POST',
    body: {
      email: email,
      password: password
    }
  });
}
