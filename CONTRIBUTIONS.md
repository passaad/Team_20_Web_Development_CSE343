# Contributions

CSE343 Web Development, Team 20.

| Member | GitHub | Area | Endpoints |
| --- | --- | --- | --- |
| Abdullah | `Abdullah4578112` | Flags and server / organizer app infrastructure | 3 |
| Abdelaziz | `zizogamal-beep` | Attendee browsing, comments and AI summary | 3 |
| Philo | `passaad` | Authentication, accounts, balance and transactions | 5 |
| Eyad | `eyadamr10` | Bookings, checkout, guest list and QR check-in | 6 |
| Ahmed | `ahmedelfadily-code` | Organizer event management | 5 |

## Abdullah: Flags and server / organizer app infrastructure

### Work

- Express app setup, CORS, error handling, configuration and database connection
- Login-token middleware, input validation and async error helper
- Flag model, flag routes and the organizer flag controls
- Organizer app shell and navigation, attendee app styling
- Seed data and concurrency demo script

### Endpoints

- `GET /api/health`
- `GET /api/flags`
- `POST /api/flags`

### Files

- `client-attendee/src/assets/background.jpg`
- `client-attendee/src/style.css`
- `client-organizer/src/App.jsx`
- `client-organizer/src/feedback/FlagControls.jsx`
- `client-organizer/src/feedback/flagsApi.js`
- `server/scripts/concurrency-demo.js`
- `server/src/app.js`
- `server/src/config.js`
- `server/src/db.js`
- `server/src/helpers/asyncHandler.js`
- `server/src/helpers/validation.js`
- `server/src/middleware/requireAuth.js`
- `server/src/models/Flag.js`
- `server/src/routes/flags.js`
- `server/src/seed.js`
- `server/src/server.js`

## Abdelaziz: Attendee browsing, comments and AI summary

### Work

- Attendee app shell, event list with search and filters, event details
- Comment model and routes, star ratings
- AI comment summary with local fallback
- Comment and summary screens, organizer app styling

### Endpoints

- `GET /api/comments/:eventId`
- `POST /api/comments`
- `GET /api/ai/:eventId`

### Files

- `client-attendee/src/App.jsx`
- `client-attendee/src/browse/EventDetail.jsx`
- `client-attendee/src/browse/EventList.jsx`
- `client-attendee/src/browse/data.js`
- `client-attendee/src/browse/shared.jsx`
- `client-attendee/src/feedback/Feedback.jsx`
- `client-attendee/src/feedback/feedbackApi.js`
- `client-organizer/src/assets/background.jpg`
- `client-organizer/src/browse/data.js`
- `client-organizer/src/style.css`
- `server/src/models/Comment.js`
- `server/src/routes/ai.js`
- `server/src/routes/comments.js`

## Philo: Authentication, accounts, balance and transactions

### Work

- Registration and login with bcrypt and JWT
- User and Transaction models, balance top-up and history
- Login, account and landing screens in the apps
- Browser API helpers and app entry points
- Server package setup and example environment file

### Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/add-money`
- `GET /api/auth/transactions`

### Files

- `.gitignore`
- `client-attendee/src/accounts/Account.jsx`
- `client-attendee/src/accounts/Login.jsx`
- `client-attendee/src/accounts/accounts.js`
- `client-attendee/src/api.js`
- `client-attendee/src/main.jsx`
- `client-organizer/src/accounts/Account.jsx`
- `client-organizer/src/accounts/Landing.jsx`
- `client-organizer/src/accounts/Login.jsx`
- `client-organizer/src/accounts/accounts.js`
- `client-organizer/src/api.js`
- `client-organizer/src/main.jsx`
- `server/.env.example`
- `server/package-lock.json`
- `server/package.json`
- `server/src/helpers/auth.js`
- `server/src/helpers/recordTransaction.js`
- `server/src/models/Transaction.js`
- `server/src/models/User.js`
- `server/src/routes/auth.js`

## Eyad: Bookings, checkout, guest list and QR check-in

### Work

- Booking model and booking service (capacity rule, payment, refunds, check-in)
- Ticket codes and QR images
- Attendee checkout and My Bookings screens
- Organizer guest list with camera QR scanning
- Attendee app project setup

### Endpoints

- `POST /api/bookings`
- `GET /api/bookings/mine`
- `GET /api/bookings/event/:eventId`
- `PATCH /api/bookings/:id/cancel`
- `PATCH /api/bookings/:id/checkin`
- `POST /api/bookings/checkin`

### Files

- `client-attendee/.gitignore`
- `client-attendee/index.html`
- `client-attendee/package-lock.json`
- `client-attendee/package.json`
- `client-attendee/src/bookings/MyBookings.jsx`
- `client-attendee/src/bookings/TicketList.jsx`
- `client-attendee/src/bookings/bookingsApi.js`
- `client-attendee/vite.config.js`
- `client-organizer/src/bookings/Guests.jsx`
- `client-organizer/src/bookings/bookingsApi.js`
- `server/src/helpers/codes.js`
- `server/src/helpers/qr.js`
- `server/src/models/Booking.js`
- `server/src/routes/bookings.js`
- `server/src/services/bookingService.js`

## Ahmed: Organizer event management

### Work

- Event model, event routes and API response shapes
- Ticket-type rules and organizer ownership checks
- Organizer dashboard and event create / edit form
- Organizer app project setup and Vercel configuration

### Endpoints

- `GET /api/events`
- `GET /api/events/:id`
- `POST /api/events`
- `PUT /api/events/:id`
- `POST /api/events/:id/cancel`

### Files

- `client-organizer/.gitignore`
- `client-organizer/index.html`
- `client-organizer/package-lock.json`
- `client-organizer/package.json`
- `client-organizer/src/events/Dashboard.jsx`
- `client-organizer/src/events/EventFormPage.jsx`
- `client-organizer/src/events/eventsApi.js`
- `client-organizer/vercel.json`
- `client-organizer/vite.config.js`
- `server/src/helpers/shape.js`
- `server/src/models/Event.js`
- `server/src/routes/events.js`

## Shared by the team

- Design of the data model and the capacity rule
- Integration, testing and deployment
