# Database schema

MongoDB collections. `TICKET` is an embedded subdocument inside `EVENT` because ticket types are always read with their event and are edited with it.

## Diagram

```mermaid
erDiagram
    USER ||--o{ EVENT : creates
    USER ||--o{ BOOKING : makes
    USER ||--o{ COMMENT : writes
    USER ||--o{ FLAG : sends
    USER ||--o{ TRANSACTION : has
    BOOKING o|--o{ TRANSACTION : records
    EVENT o|--o{ TRANSACTION : "relates to"
    EVENT ||--|{ TICKET : defines
    EVENT ||--o{ BOOKING : has
    EVENT ||--o{ COMMENT : receives
    EVENT ||--o{ FLAG : about

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role
        number balance
    }
    EVENT {
        ObjectId _id PK
        ObjectId organizerId FK
        string organizerName
        string organizerEmail
        string title
        string description
        string category
        Date startsAt
        string venue
        string imageUrl
        string status
    }
    TICKET {
        ObjectId _id PK
        string name
        number price
        number quantity
        number sold
    }
    BOOKING {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId ticketId
        string eventTitle
        string ticketName
        ObjectId attendeeId FK
        string attendeeEmail
        string attendeeName
        number quantity
        number total
        string code UK
        string qrDataUrl
        string status
        boolean checkedIn
        Date checkedInAt
    }
    COMMENT {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId attendeeId FK
        string attendeeName
        string text
        number stars
    }
    FLAG {
        ObjectId _id PK
        string flagType
        ObjectId eventId FK
        string targetEmail
        string targetName
        string reason
        ObjectId createdBy FK
    }
    TRANSACTION {
        ObjectId _id PK
        ObjectId userId FK
        string kind
        number amount
        number balanceAfter
        string description
        ObjectId eventId FK
        ObjectId bookingId FK
    }
```

## Collections

Every collection also stores `createdAt` and `updatedAt`.

### `users`
One account per email. `role` is `attendee` or `organizer`. Passwords are stored as bcrypt hashes, never in plain text.

### `events`
Created by an organizer. `status` is `Active` or `Cancelled`. Ticket types live in the `tickets` array. Remaining seats are **never stored**: they are always `quantity - sold`.

### `tickets` (embedded in `events`)
Each ticket type has a `name`, `price`, `quantity` and `sold`. The API keeps `sold` accurate:

- Booking: atomic `$inc` on `sold` only if `sold <= quantity - requested`.
- Cancelling: atomic `$inc` on `sold` by `-quantity`, only if `sold >= quantity` and after the booking was flipped to `Cancelled`.
- Editing: `name`, `price` and `quantity` are set with a condition on `sold`; the edit never writes `sold`.

This is the capacity rule from the project brief. Because the check and the increment happen in one MongoDB command, two simultaneous bookings cannot both take the last seat.

### `bookings`
One row per purchase. `code` is unique and is what the QR image encodes. `status` is `Confirmed` or `Cancelled`; `checkedIn` records whether the ticket was used. Cancel and check-in both start with one atomic `findOneAndUpdate` on `{ _id, status: 'Confirmed', checkedIn: false }`, so a double click can only refund or check in once.

### `comments`
A rating from 1 to 5 stars plus text. Only a user with a confirmed booking for that event can create one.

### `flags`
`flagType` is `organizer` (an attendee reports an organizer) or `attendee` (an organizer reports a guest). The reason is stored with the date. `createdBy` is the user who flagged, and a unique index on `(createdBy, eventId, flagType, targetEmail)` stops the same person from flagging the same target twice for one event.

### `transactions`
One row for each balance change. `kind` is `add-money`, `booking`, `ticket-sale`, `refund` or `sale-reversal`. `amount` is negative when money leaves the account, and `balanceAfter` is the balance after the change. `eventId` and `bookingId` are empty for top-ups.

## Indexes to add in production

```js
db.users.createIndex({ email: 1 }, { unique: true });
db.bookings.createIndex({ code: 1 }, { unique: true });
db.bookings.createIndex({ eventId: 1, attendeeId: 1 });
db.comments.createIndex({ eventId: 1 });
db.flags.createIndex(
  { createdBy: 1, eventId: 1, flagType: 1, targetEmail: 1 },
  { unique: true }
);
db.events.createIndex({ startsAt: 1 });
```

The `users.email`, `bookings.code` and the flags compound unique indexes already come from the Mongoose schemas, as does an index on `transactions` (`{ userId: 1, createdAt: -1 }`). The others are not in the schemas.
