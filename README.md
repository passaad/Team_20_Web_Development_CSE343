# Event Ticketing Platform

CSE343 Web Development, Team 20.

A MERN project with two separate React apps and one Express + MongoDB API.

## Live links

| Part | Host | URL |
| --- | --- | --- |
| Attendee app | Vercel | https://eventattendee.vercel.app |
| Organizer app | Vercel | https://eventorganizer-sepia.vercel.app |
| API | Railway | https://team20webdevelopmentcse343-production-80bb7339.up.railway.app |
| API health check | Railway | https://team20webdevelopmentcse343-production-80bb7339.up.railway.app/api/health |

Repository: https://github.com/passaad/Team_20_Web_Development_CSE343

## Project structure

```
client-attendee/    React + Vite app for attendees
client-organizer/   React + Vite app for organizers
server/             Express API, Mongoose models, seed and demo scripts
```

## Features

### Attendee app
- Sign up and log in
- Browse upcoming events, search by title or venue, filter by category and date
- Add money to an account balance and see the balance history
- Book up to 10 tickets at a time, paid from the balance
- Get a unique ticket code and QR image for each booking
- View and cancel bookings, with a refund to the balance
- Rate and comment on events (needs a confirmed booking)
- Summarize an event's comments
- Flag the organizer of a booked event

### Organizer app
- Sign up and log in
- Create, edit and cancel events with several ticket types
- View the bookings and guest list of each event
- Check in guests by typing the ticket code or scanning the QR code with the camera
- Flag an attendee
- See the account balance and its history

### Business rules
- **No overselling:** seats are taken with one conditional MongoDB update that succeeds only if enough seats remain.
- Booking moves the price from the attendee's balance to the organizer's balance. Cancelling reverses it and returns the seats.
- Cancelling an event cancels and refunds its confirmed bookings that are not checked in.
- A booking cannot be cancelled after check-in or after the event has started.
- Ticket quantity cannot be lowered below the number sold, and ticket types with sales cannot be removed.
- Organizers can edit and check in only for their own events.

Payments are simulated. No real money is involved.

## Technologies

- **Frontend:** React 18, Vite 6, html5-qrcode (camera scanning)
- **Backend:** Node.js, Express 4, Mongoose, MongoDB
- **Security:** JWT login tokens (7 days), bcrypt password hashes, role checks, CORS allow-list
- **Other:** qrcode (ticket images), OpenRouter (optional AI summary)

## Run locally

You need Node.js 20 or newer, npm, and a MongoDB database (local or Atlas).

```bash
git clone https://github.com/passaad/Team_20_Web_Development_CSE343.git
cd Team_20_Web_Development_CSE343
```

**1. API** (start this first)

```bash
cd server
npm install
cp .env.example .env    # then edit .env
npm run dev
```

It runs at `http://localhost:4000`. `http://localhost:4000/api/health` should return `{"status":"ok"}`.

**2. Attendee app** (new terminal, from the project root)

```bash
cd client-attendee
npm install
npm run dev
```

Open `http://localhost:5173`.

**3. Organizer app** (new terminal, from the project root)

```bash
cd client-organizer
npm install
npm run dev
```

Open `http://localhost:5174/organizer-portal/`.

Both dev servers forward `/api` to port 4000.

## Environment variables (`server/.env`)

| Name | Default | Purpose |
| --- | --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/event-ticketing` | Database connection string |
| `PORT` | `4000` | API port |
| `JWT_SECRET` | development value | Token signing key |
| `ATTENDEE_URL` | `http://localhost:5173` | Allowed attendee origin |
| `ORGANIZER_URL` | `http://localhost:5174` | Allowed organizer origin |
| `OPENROUTER_API_KEY` | empty | Enables the AI comment summary |
| `AI_MODEL` | `google/gemma-4-26b-a4b-it` | Model used for the summary |

The frontends read `VITE_API_URL` at build time. Without it they call `/api`.

## Demo data

```bash
cd server
npm run seed
```

> **Warning:** this deletes all users, events, bookings and comments in the database named by `MONGO_URI`.

| App | Email | Password |
| --- | --- | --- |
| Organizer | `alex@example.com` | `password123` |
| Attendee | `sam@example.com` | `password123` |
| Attendee | `priya@example.com` | `password123` |

Demo accounts start with a balance of 0. Add money under **My Account** before booking a paid ticket.

## Concurrency demo

```bash
cd server
npm run demo:concurrency
```

The script sends 20 bookings at once for a ticket type with 5 seats. The expected result is 5 successes and 15 failures. It leaves its demo users, event and bookings in the database.

## API reference

All paths start with `/api`. Protected routes need the header `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Create an account |
| POST | `/auth/login` | Public | Log in |
| GET | `/auth/me` | Logged in | Current user and balance |
| POST | `/auth/add-money` | Logged in | Add to the balance |
| GET | `/auth/transactions` | Logged in | Balance history |
| GET | `/events` | Public | List events (`search`, `category`, `date`; `mine=true` needs login) |
| GET | `/events/:id` | Public | One event |
| POST | `/events` | Organizer | Create an event |
| PUT | `/events/:id` | Organizer (owner) | Edit an event |
| POST | `/events/:id/cancel` | Organizer (owner) | Cancel an event and refund |
| POST | `/bookings` | Attendee | Book tickets |
| GET | `/bookings/mine` | Attendee | Own bookings |
| GET | `/bookings/event/:eventId` | Organizer (owner) | Bookings of an event |
| PATCH | `/bookings/:id/cancel` | Attendee (owner) | Cancel a booking |
| PATCH | `/bookings/:id/checkin` | Organizer (owner) | Check in by booking id |
| POST | `/bookings/checkin` | Organizer (owner) | Check in by ticket code |
| GET | `/comments/:eventId` | Public | Comments of an event |
| POST | `/comments` | Attendee with booking | Add a comment and rating |
| GET | `/ai/:eventId` | Public | Comment summary (10 requests per minute) |
| GET | `/flags` | Logged in | Flags you created |
| POST | `/flags` | Logged in | Flag an organizer or attendee |

## Database collections

| Collection | Main fields | Links to |
| --- | --- | --- |
| `users` | name, email, passwordHash, role, balance | |
| `events` | title, category, startsAt, venue, status, tickets[name, price, quantity, sold] | organizer (user) |
| `bookings` | quantity, total, code, qrDataUrl, status, checkedIn | event, ticket, attendee |
| `comments` | text, stars | event, attendee |
| `flags` | flagType, targetEmail, reason | event, creator |
| `transactions` | kind, amount, balanceAfter, description | user, event, booking |

## AI summary

With `OPENROUTER_API_KEY` set, comments are summarized by the configured model. Without a key, or if the request fails, the API returns a local summary built from the average rating and most common words. The response field `source` is `ai` or `local`.

## Team and documentation

| Member | Area |
| --- | --- |
| Abdullah | Flags and server / organizer app infrastructure |
| Abdelaziz | Attendee browsing, comments and AI summary |
| Philo | Authentication, accounts, balance and transactions |
| Eyad | Bookings, checkout, guest list and QR check-in |
| Ahmed | Organizer event management |

- [API documentation](docs/API.md)
- [Database schema](docs/DATABASE.md)
- [Contributions](CONTRIBUTIONS.md)
- [Deployment](DEPLOYMENT.md)
