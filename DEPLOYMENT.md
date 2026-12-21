# Deployment

The project is deployed as three separate services plus a MongoDB database, all built from
https://github.com/passaad/Team_20_Web_Development_CSE343.

| Part | Host | Repository folder | URL |
| --- | --- | --- | --- |
| API | Railway | `server` | https://team20webdevelopmentcse343-production-80bb7339.up.railway.app |
| Attendee app | Vercel | `client-attendee` | https://eventattendee.vercel.app |
| Organizer app | Vercel | `client-organizer` | https://eventorganizer-sepia.vercel.app |
| Database | MongoDB Atlas | | private connection string |

The steps below reproduce this setup.

## 1. Database (MongoDB Atlas)

1. Create a cluster and a database user.
2. Under **Network Access**, allow the API host to connect. Railway's outgoing IP is not fixed by default, so `0.0.0.0/0` is the simple choice. Use a strong database password.
3. Copy the connection string:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/DATABASE`

## 2. API (Railway)

Create a service from the GitHub repository with these settings:

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Install command | `npm install` |
| Start command | `npm start` |

Variables:

| Name | Value |
| --- | --- |
| `MONGO_URI` | Atlas connection string |
| `JWT_SECRET` | long random string |
| `NODE_ENV` | `production` (the server then refuses to start without `JWT_SECRET`) |
| `ATTENDEE_URL` | `https://eventattendee.vercel.app` |
| `ORGANIZER_URL` | `https://eventorganizer-sepia.vercel.app` |
| `OPENROUTER_API_KEY` | optional, enables the AI summary |
| `AI_MODEL` | optional |

Railway provides `PORT`. Generate a public domain under the service's networking settings.

## 3. Frontends (Vercel)

Create two Vercel projects from the same repository.

| Setting | Attendee | Organizer |
| --- | --- | --- |
| Root directory | `client-attendee` | `client-organizer` |
| Framework preset | Vite | Vite |
| Build command | `npm run build` | `npm run build` |
| Output directory | `dist` | `dist` |

Both projects need this variable:

```
VITE_API_URL=https://team20webdevelopmentcse343-production-80bb7339.up.railway.app/api
```

Keep `https://` and `/api`. The value is built into the app, so redeploy after changing it.

The organizer app is built with `base: '/organizer-portal/'`. Its `vercel.json` rewrites those paths to the built files, so both the root URL and `/organizer-portal/` work.

## 4. CORS

The API accepts browser requests from `ATTENDEE_URL`, `ORGANIZER_URL` and `http://localhost:5173` to `5177`. Enter the deployed URLs exactly, with `https://` and no trailing slash.

## 5. Demo data

To load demo accounts and events into an empty database, run from your computer with `server/.env` pointing at it:

```bash
cd server
npm install
npm run seed
```

This deletes existing users, events, bookings and comments first.

## 6. Verification checklist

- [ ] `/api/health` returns `{"status":"ok"}`
- [ ] Both apps load and can log in
- [ ] An organizer can create an event and it appears in the attendee app
- [ ] An attendee can add money, book a ticket and see the QR code
- [ ] The organizer can check that ticket in, by code and by camera
- [ ] Cancelling a booking returns the money and the seats
- [ ] No `.env` file, password or API key is in the repository

## Troubleshooting

| Problem | Check |
| --- | --- |
| Requests go to the Vercel domain and fail | `VITE_API_URL` is missing; set it and redeploy |
| CORS error in the browser console | `ATTENDEE_URL` / `ORGANIZER_URL` do not match the site address exactly |
| API does not start | `MONGO_URI`, `JWT_SECRET` and Atlas Network Access; read the Railway logs |
| Camera does not open | Allow camera access; browsers require HTTPS or `localhost` |

## Known limitations

- The summary rate limit is kept in memory. Behind a hosting proxy, users may share one limit.
