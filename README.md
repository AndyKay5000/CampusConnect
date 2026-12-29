# CampusConnect — Campus Events and Announcements Management System

A responsive full-stack web application prototype for the CIIS 371 individual capstone. It helps students view campus events and announcements while authorized administrators manage the information.

## Technology
- HTML5, CSS3 and vanilla JavaScript
- Node.js and Express REST API
- SQLite database (`better-sqlite3`)
- Express sessions stored in SQLite
- bcrypt password hashing, Helmet security headers and login rate limiting

## Requirements
- Node.js 20 or newer
- npm

## Run locally
1. Extract this folder and open it in VS Code.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Change `SESSION_SECRET` and `ADMIN_PASSWORD` in `.env`.
6. Run `npm start`.
7. Open `http://localhost:3000`.

On Windows PowerShell, copy the environment file with:
`Copy-Item .env.example .env`

Initial local demo login (change before use): username `admin`, password `ChangeThisPassword123!`.

## Main features
- Browse events and announcements.
- Search events by text and filter by category.
- Admin sign-in and sign-out.
- Create and delete events and announcements.
- Server-side validation and persistent SQLite storage.
- Session cookie configured as HttpOnly and SameSite=Lax; secure cookies enabled in production.
- Login rate limiting and Helmet security headers.

## API routes
- `GET /api/health`
- `GET /api/events?q=&category=`
- `GET /api/announcements`
- `POST /api/login`, `GET /api/session`, `POST /api/logout`
- `POST /api/events`, `DELETE /api/events/:id` (admin)
- `POST /api/announcements`, `DELETE /api/announcements/:id` (admin)

## Database
The SQLite database and session store are created in `data/` on first run. Keep `data/` out of public source control if it contains real user data.

## Important deployment note
This project uses a local SQLite file. Deploy it only to a host with persistent disk storage, and configure the persistent disk for the `data/` directory. If the selected host does not provide persistent storage, use a managed database instead. Set `NODE_ENV=production`, a strong `SESSION_SECRET`, and a strong unique admin password. Never publish `.env`.

## Testing checklist
See `TESTING_CHECKLIST.md`. Do not mark tests as passed until they have been run on the target machine and deployment.

## Academic integrity
AI-assisted development was used in preparing this prototype and documentation. The student must review, understand, test, adapt, and disclose assistance in accordance with the CIIS 371 outline and university policy. Do not submit code that you cannot explain.
