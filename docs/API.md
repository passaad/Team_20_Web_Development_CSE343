# API documentation

Base URL in development: `http://localhost:4000/api`

All request and response bodies are JSON. Send the login token in the header of every protected request:

```
Authorization: Bearer <token>
```

Errors return a JSON body like `{ "message": "Not enough tickets left." }` with a 4xx status code.

---

## Authentication

### POST `/auth/register`

Create an account. `role` is `attendee` or `organizer`.

```json
{
  "name": "Sam Taylor",
  "email": "sam@example.com",
  "password": "password123",
  "role": "attendee"
}
```

Response `201`:

```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": "...", "name": "Sam Taylor", "email": "sam@example.com", "role": "attendee", "balance": 0 }
}
```

### POST `/auth/login`

```json
{ "email": "sam@example.com", "password": "password123" }
```

Response `200`: same shape as register.

### GET `/auth/me`

Returns the logged-in user, including the `balance` field.

Response `200`:

```json
{
  "user": { "id": "...", "name": "Sam Taylor", "email": "sam@example.com", "role": "attendee", "balance": 5 }
}
```

### POST `/auth/add-money`

Adds money to the logged-in user's balance. Body:

```json
{ "amount": 5 }
```

Response `200`: `{ "user": { ... } }` with the new balance. The amount must be more than 0.

### GET `/auth/transactions`

Token required. Returns the user's 100 most recent balance changes, newest first. `kind` is `add-money`, `booking`, `ticket-sale`, `refund` or `sale-reversal`.

```json
[
  {
    "id": "...",
    "kind": "add-money",
    "amount": 50,
    "balanceAfter": 50,
    "description": "Money added to balance",
    "eventId": null,
    "bookingId": null,
    "date": "2026-12-22T10:00:00.000Z"
  }
]
```

---

## Events

### GET `/events`

Public. Without `mine=true`, only `Active` events that have not started are returned. Optional query strings:

| Query | Meaning |
| --- | --- |
| `search` | Matches title or venue, case insensitive. Regex symbols like `.` and `*` are escaped and treated as plain text |
| `category` | Exact category |
| `date` | Events starting on or after this `YYYY-MM-DD` |
| `mine` | `true` — only the logged-in organizer's events (needs token) |

Response `200` is an array of events:

```json
[
  {
    "id": "650...",
    "organizerId": "64f...",
    "organizerName": "Alex Morgan",
    "organizerEmail": "alex@example.com",
    "title": "Spring Music Festival",
    "description": "Live music and food stalls in the park.",
    "category": "Music",
    "startsAt": "2027-06-12T18:00",
    "venue": "Central Park",
    "imageUrl": "https://...",
    "status": "Active",
    "tickets": [
      { "id": "651...", "name": "General", "price": 25, "quantity": 40, "sold": 3, "remaining": 37 }
    ],
    "capacity": 40,
    "sold": 3,
    "remaining": 37,
    "revenue": 75,
    "rating": { "average": 4.5, "count": 2 }
  }
]
```

### GET `/events/:id`

Public. One event in the same shape.

### POST `/events`

Organizer token required.

```json
{
  "title": "Spring Music Festival",
  "description": "Live music in the park.",
  "category": "Music",
  "startsAt": "2027-06-12T18:00",
  "venue": "Central Park",
  "imageUrl": "https://...",
  "tickets": [
    { "name": "General", "price": 25, "quantity": 40 },
    { "name": "VIP", "price": 75, "quantity": 10 }
  ]
}
```

Response `201`: the new event.

### PUT `/events/:id`

Organizer token required, owner only. Same body as create, and fields left out are not changed. Ticket rows may include `id` from the existing event.

How ticket edits work (no full-document save):

- The plain fields are updated with one atomic `$set`.
- A row with an `id` runs one conditional `updateOne` with the filter `tickets: { $elemMatch: { _id, sold: { $lte: newQuantity } } }`. Only `name`, `price` and `quantity` are set. A quantity lower than sold returns `You cannot set seats lower than already sold (X).`
- A row without an `id` is `$push`ed with `sold: 0`.
- A ticket type missing from the request is `$pull`ed only while `sold: 0`. Otherwise the server answers `Tickets with sales cannot be removed.`
- `sold` is never taken from the request body.

### POST `/events/:id/cancel`

Organizer token required, owner only. The status changes `Active` → `Cancelled` with one atomic update, so a double submit only refunds once. Then every `Confirmed`, not checked-in booking of the event is cancelled with the same atomic cancel flow: the attendee is refunded and the organizer is debited. Checked-in bookings are left alone. The response is the event (already `Cancelled` if it was cancelled before). Attendee bookings that are refunded show as `Cancelled` in My Bookings.

---

## Bookings

### POST `/bookings`

Attendee token required.

```json
{ "eventId": "650...", "ticketId": "651...", "quantity": 2 }
```

Response `201`:

```json
{
  "id": "652...",
  "eventId": "650...",
  "eventTitle": "Spring Music Festival",
  "ticketId": "651...",
  "ticketName": "General",
  "attendeeName": "Sam Taylor",
  "attendeeEmail": "sam@example.com",
  "quantity": 2,
  "total": 50,
  "code": "TKT-3F9A21C0",
  "qrDataUrl": "data:image/png;base64,...",
  "status": "Confirmed",
  "checkedIn": false,
  "checkedInAt": null,
  "createdAt": "2026-12-22T10:00:00.000Z"
}
```

**Limits:** `quantity` is a whole number from 1 to 10. Cancelled events cannot be booked.

**Event start rule:** events whose `startsAt` is in the past are rejected with `This event has already started, so tickets can no longer be booked.`

**Balance rule:** the attendee's balance is deducted first with one atomic `User.findOneAndUpdate({ _id, balance: { $gte: total } }, { $inc: { balance: -total } })`. If nothing matches, the request fails with `Insufficient balance.` This deduction can never take the balance below zero.

**Capacity rule:** then the server takes the seats with one atomic `findOneAndUpdate` using `$elemMatch` on `{ _id, quantity, sold <= quantity - requested }` and `$inc` on `sold`. If another booking took the seats first, the update matches nothing, the attendee is refunded immediately and the request fails with `Not enough tickets left. Someone else just booked them.`

**Money rule:** the attendee pays, the organizer earns. If saving the booking fails, both the seats and the money are given back. The organizer is credited only after the booking exists. If the booking is later cancelled, the attendee gets the total back and the organizer loses it.

### GET `/bookings/mine`

Attendee token required. Returns that attendee's bookings.

### GET `/bookings/event/:eventId`

Organizer token required, owner only. Returns the guest list for that event.

### PATCH `/bookings/:id/cancel`

Attendee token required, owner only. Cancelling after the event started is refused.

The status is flipped first with `findOneAndUpdate({ _id, status: 'Confirmed', checkedIn: false }, { status: 'Cancelled' })`. Only the request that wins the flip gives the seats back and refunds the money, so a double submit refunds exactly once. The loser gets `This booking is already cancelled.` or `This booking was already checked in, so it cannot be cancelled.`

### PATCH `/bookings/:id/checkin`

Organizer token required, owner only. One atomic flip (`status: 'Confirmed'`, `checkedIn: false` → `checkedIn: true`). Of two parallel check-ins exactly one succeeds; the other gets `This ticket was already checked in.` A cancelled booking gets `This booking is cancelled.`, and a cancelled event gets `This event is cancelled.`

### POST `/bookings/checkin`

Organizer token required. QR bonus: check in by ticket code.

```json
{ "code": "TKT-3F9A21C0" }
```

This uses the same atomic check-in as above. `404 No ticket has that code.` for an unknown code.

---

## Comments and ratings

### GET `/comments/:eventId`

Public. Returns comments for the event, newest first.

### POST `/comments`

Attendee token required, confirmed booking required.

```json
{ "eventId": "650...", "text": "Great lineup!", "stars": 5 }
```

`stars` must be a whole number from 1 to 5.

---

## Flags

### GET `/flags`

Token required. Optional `flagType` (`organizer` / `attendee`) and `eventId` query strings. Only flags created by the logged-in user are returned.

### POST `/flags`

Token required. Attendees may flag organizers; organizers may flag attendees.

```json
{
  "flagType": "attendee",
  "eventId": "650...",
  "targetEmail": "sam@example.com",
  "reason": "Did not show up."
}
```

For `flagType: "organizer"`, the target comes from the event's organizer, so `targetEmail` is not sent. The attendee must have a booking for that event (any status).

For `flagType: "attendee"`, the organizer must own the event and the attendee must have a booking for it.

A user cannot flag the same target for the same event and type twice: the `flags` collection has a unique index on `(createdBy, eventId, flagType, targetEmail)` and the API answers `You already flagged this person for this event.`

---

## AI summary

### GET `/ai/:eventId`

Public. A bad id returns `400 That id is not valid.` Returns:

```json
{
  "summary": "Attendees liked the friendly crowd and the great lineup.",
  "count": 2,
  "average": "4.5",
  "source": "ai"
}
```

With no comments it returns a friendly "nothing to summarize" message. `source` is `ai` when a generative model answered and `local` when the word-count fallback was used.

- With `OPENROUTER_API_KEY` (or the older `OPENAI_API_KEY`) set, the route calls OpenRouter with model `AI_MODEL` (default `google/gemma-4-26b-a4b-it`), `max_tokens` 200 and a 10 second timeout.
- Without a key, or when the request fails, it returns the local summary and logs the reason with `console.warn`.
- The route is limited to 10 requests per minute per IP (`429 Too many summary requests. Please try again in a minute.`).

---

## Health check

### GET `/health`

Returns `{ "status": "ok" }`.
