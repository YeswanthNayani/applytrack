# ApplyTrack

**A job application tracker with a Kanban pipeline, built with the MERN stack.**

Job hunting means juggling dozens of applications at different stages, and follow-ups are easy to forget. ApplyTrack keeps every application in one pipeline (Wishlist → Applied → Interview → Offer / Rejected), highlights follow-ups that are overdue, and shows where your search stands at a glance.

- **Live demo:** TODO add your deployed link, or delete this line
- **Demo video:** TODO add your Loom / YouTube link

## Screenshots

> TODO: save your screenshots in `docs/screenshots/` with these names (or change the paths below).

| Dashboard | Add / edit application |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Modal](docs/screenshots/modal.png) |

| Login | Mobile |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Mobile](docs/screenshots/mobile.png) |

## Features

**Core workflow**
- Register and log in (JWT authentication); sessions survive a page refresh
- Add, edit and delete applications (company, role, status, location, job link, applied date, follow-up date, notes)
- **Kanban board:** drag a card to another column to change its status (a dropdown on each card does the same for keyboard and touch users)
- **Follow-up tracking:** applications whose follow-up date has passed are highlighted and counted as "overdue" (offers and rejections are never overdue)
- **Dashboard stats:** totals, active applications, interviews, offers, applications in the last 30 days, overdue follow-ups (computed on the server with a MongoDB aggregation)
- Search by company or role (debounced) and an "overdue only" filter

**Engineering details**
- Every request is validated with Zod; errors return one consistent JSON shape
- Every database query is scoped to the logged-in user, so users can never read or change each other's data
- Optimistic UI on drag and drop, with rollback and an error message if the server rejects the change
- Helmet security headers, CORS allow-list, request size limit, and rate limiting on login/register
- Automated API tests (Jest + Supertest)

## Technologies used

| Layer | Tools |
| --- | --- |
| Database | MongoDB Atlas, Mongoose |
| Backend | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, `express-rate-limit`, Morgan |
| Frontend | React 18, Vite, React Router, Axios, plain CSS (with dark-mode support) |
| Testing | Jest, Supertest |
| AI tooling | Code0 VS Code extension (see [AI development experience](#ai-development-experience-code0)) |

## Application architecture

```mermaid
flowchart LR
  A["React app (Vite)"] -->|"HTTP + JWT"| B["Express API"]
  B --> C["Zod validation"]
  C --> D["JWT auth middleware"]
  D --> E["Controllers"]
  E --> F["Mongoose models"]
  F --> G[("MongoDB Atlas")]
  B -.->|"any error"| H["Central error handler"]
```

**How a request flows:** route → `validate` (Zod checks and cleans the input) → `protect` (verifies the JWT and loads the user) → controller (business logic, always filtered by the user's id) → Mongoose model → MongoDB. Anything thrown along the way reaches one error handler that returns `{ success: false, message, errors? }`.

```
applytrack/
├── server/
│   ├── src/
│   │   ├── config/        env, database connection, shared constants
│   │   ├── models/        User, Application (Mongoose schemas, indexes, virtuals)
│   │   ├── controllers/   auth, applications, stats
│   │   ├── routes/        URL → middleware → controller wiring
│   │   ├── middleware/    auth (JWT), validate (Zod), errorHandler
│   │   ├── validators/    Zod schemas for every endpoint
│   │   ├── utils/         ApiError, asyncHandler, token, escapeRegex
│   │   ├── app.js         builds the Express app (no listen, so tests can import it)
│   │   └── server.js      connects to MongoDB and starts listening
│   └── tests/             Jest + Supertest API tests
└── client/
    └── src/
        ├── api/           axios instance (token + error handling) and service functions
        ├── context/       AuthContext (login state, session restore)
        ├── components/    KanbanBoard, ApplicationCard, ApplicationModal, StatsCards, FilterBar
        ├── pages/         AuthPage (login/register), Dashboard
        ├── hooks/         useDebounce
        └── utils/         constants, date and URL helpers
```

**Data model**

- `User`: `name`, `email` (unique, lowercase), `password` (bcrypt hash, hidden from queries by default)
- `Application`: `user` (owner), `company`, `role`, `status` (`wishlist | applied | interview | offer | rejected`), `location`, `jobUrl`, `notes`, `appliedDate`, `followUpDate`, timestamps. Indexed on `{ user, status }` and `{ user, createdAt }`. `isOverdue` is a virtual field computed when read, so it can never go stale.

## Setup and installation

**Prerequisites:** Node.js 18 or newer, Git, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or a local MongoDB).

```bash
git clone https://github.com/<your-username>/applytrack.git
cd applytrack
```

### 1. Backend

```bash
cd server
npm install
```

Create your environment file (Windows: `copy .env.example .env`, macOS/Linux: `cp .env.example .env`) and fill it in:

| Variable | Meaning |
| --- | --- |
| `MONGO_URI` | Atlas connection string, including the database name, e.g. `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/applytrack?retryWrites=true&w=majority` |
| `JWT_SECRET` | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `PORT` | API port (default `5000`) |
| `CLIENT_URL` | Frontend origin allowed by CORS (default `http://localhost:5173`) |

In Atlas, create a database user and under *Network Access* allow your IP address.

### 2. Frontend

```bash
cd client
npm install
```

No configuration is needed for development: Vite proxies `/api` requests to `http://localhost:5000`. For a deployed frontend, set `VITE_API_URL` (see `client/.env.example`).

## Running the application

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev
```

```bash
# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open <http://localhost:5173>, create an account, and add your first application.

Production build of the frontend: `npm run build` inside `client`. Production start of the API: `npm start` inside `server`.

## API reference

All responses are JSON: `{ success: true, data, ... }` or `{ success: false, message, errors? }`. Routes marked 🔒 need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account, returns user and token |
| POST | `/api/auth/login` | Log in, returns user and token |
| GET | `/api/auth/me` 🔒 | Current user (used to restore a session) |
| GET | `/api/applications` 🔒 | List with `status`, `search`, `overdue`, `sort`, `page`, `limit` |
| POST | `/api/applications` 🔒 | Create an application |
| GET | `/api/applications/:id` 🔒 | Get one application |
| PATCH | `/api/applications/:id` 🔒 | Partial update (the Kanban board sends only `status`) |
| DELETE | `/api/applications/:id` 🔒 | Delete an application |
| GET | `/api/stats` 🔒 | Dashboard numbers (aggregation) |
| GET | `/api/health` | Health check |

Status codes used: `200` OK, `201` created, `204` deleted, `400` validation error, `401` not authenticated, `404` not found (also used for other users' records), `409` duplicate email, `500` unexpected error.

## Testing

```bash
cd server
npm test
```

The API tests (Jest + Supertest) call the real Express app and a real MongoDB database. They automatically use a **separate database named `applytrack_test`** on the same cluster, so your real data is never touched, and they refuse to run on any database whose name does not end in `_test`.

What is covered:
- **Auth:** registration, password hashing, email normalisation, duplicate email (409), login success and failure, expired / forged / orphaned tokens
- **Applications:** create with defaults, validation errors per field, `javascript:` URLs rejected, list filters (status, search, overdue), sorting, pagination, partial updates, clearing a date, delete
- **Security:** a user cannot read, update or delete another user's application, and cannot create or reassign data by sending a `user` field
- **Stats:** per-status counts, active, overdue and last-30-days numbers, isolation between users
- **App basics:** health check, 404 JSON, malformed JSON, routes that require a token

TODO: after running `npm test`, add one line with your result, e.g. "All N tests pass".

The frontend was also exercised manually: register, log in, add, edit and delete applications, drag between columns, search and filter, log out, and error cases such as a wrong password or a stopped API.

## Design decisions

- **`app.js` is separate from `server.js`**, so tests can import the app without opening a port or a database connection.
- **JWT carries only the user id.** The user is loaded from the database on every request, so deleting a user revokes access immediately.
- **404 instead of 403 for other users' records**, so the API never confirms that someone else's id exists.
- **Zod strips unknown fields**, which prevents mass assignment (for example sending `user` to claim someone else's data).
- **`isOverdue` is computed, not stored**, so it is always correct.
- **Native HTML5 drag and drop** instead of a library: fewer dependencies, easy to explain, and the dropdown on each card covers keyboard and touch users.
- **Search text is regex-escaped** before it reaches MongoDB, so characters like `(` or `+` are matched literally.
- **Out-of-order responses are ignored** in the dashboard, so fast typing in the search box can never show stale results.

## Known limitations

- The board loads up to 100 applications at once (the API supports pagination; the UI does not page yet).
- No status history, so there is no "interview rate" statistic.
- Follow-up reminders are visual only (no email or push notifications).
- No password reset, email verification or refresh tokens.
- The JWT is stored in `localStorage`, which is simple but exposed to XSS; httpOnly cookies would be stronger.
- HTML5 drag and drop does not work on touch screens; the status dropdown on each card is the fallback.
- Rate limiting is applied only to the auth routes.
- API tests need a reachable MongoDB (Atlas or local) because they run against a real database.

## Future improvements

Status change history and conversion stats, email reminders, CSV export, interview notes and contacts per application, httpOnly cookie auth with refresh tokens, and end-to-end browser tests.

## AI development experience (Code0)

> TODO: replace everything in this section with your own words. Write only what really happened: the evaluators read this closely and may ask you about it. Delete these instruction lines when done.

I used the **Code0** VS Code extension during development. TODO: 2 to 4 sentences in your own words: how you used it overall, where it helped most, where it was less useful, and how you decided whether to trust its output.

### Specific tasks where I used Code0

Document 3 to 5 activities in this format. Keep each one honest and specific.

#### 1. TODO: short title (e.g. "Understanding the error-handling middleware")
- **What I asked Code0:** TODO the actual prompt
- **What it produced:** TODO summary
- **What I verified myself:** TODO e.g. ran it, tested in the browser or Thunder Client, checked the data in Atlas, read the code line by line
- **What I changed or what it got wrong:** TODO at least one example across your activities where you corrected or rejected its output
- **Outcome:** TODO

#### 2. TODO: title
- **What I asked Code0:** TODO
- **What it produced:** TODO
- **What I verified myself:** TODO
- **What I changed or what it got wrong:** TODO
- **Outcome:** TODO

#### 3. TODO: title
- **What I asked Code0:** TODO
- **What it produced:** TODO
- **What I verified myself:** TODO
- **What I changed or what it got wrong:** TODO
- **Outcome:** TODO

<!-- Add a 4th and 5th activity if you have them. Ideas: explaining a file, debugging a real error, a refactor, writing tests, reviewing the API for security issues. -->

## Author

TODO: your name · your email or LinkedIn · your GitHub profile
