# Antideploy Server Health Monitor

A small Express dashboard that checks:
- Frontend: the dashboard page has loaded in the browser.
- Backend: the `/api/health` endpoint responds.
- PostgreSQL: the server runs a real `SELECT 1` query.
- Runtime: Node.js version, platform, uptime, and response times.

## Requirements

- Node.js 18+
- A PostgreSQL database
- `DATABASE_URL` environment variable

## Run locally

```bash
npm install
```

Set your database connection string.

PowerShell:
```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
npm start
```

macOS/Linux:
```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE" npm start
```

Open `http://localhost:3000`.

If your database provider requires SSL, set `DATABASE_SSL=true`. Use the exact SSL instructions provided by your database host. Do not expose your database URL in frontend JavaScript or commit it to GitHub.

## Deploy to Antideploy

1. Create a new Node.js application/project in Antideploy.
2. Upload this project or connect its GitHub repository.
3. Set the start command to `npm start` if Antideploy asks for one.
4. Add `DATABASE_URL` in the project's server-side environment variables. Copy the connection string from your Antideploy PostgreSQL database page.
5. If Antideploy requires SSL for PostgreSQL, set `DATABASE_SSL=true`; otherwise leave it unset.
6. Deploy and open the app's public URL.
7. The dashboard should show Frontend, Backend API, and Database statuses.

Do not paste the database URL into chat, browser code, screenshots, or public source files.

## Health endpoint

`GET /api/health`

Returns JSON with server uptime, Node.js version, backend status, database status, and query timings. It executes `SELECT 1` only; it does not create, update, or delete records.

## Notes

- The frontend status means the dashboard page is loaded in the current browser. It is not an independent external uptime monitor.
- The backend and database are checked from the deployed server.
- A database status of `not_configured` means `DATABASE_URL` is missing.
- This is a basic diagnostic dashboard, not a security scanner or a 24/7 external monitoring service.
