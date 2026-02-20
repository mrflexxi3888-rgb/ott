# CineBloom OTT Platform

A complete OTT starter platform with a cute visual design, live online movie/series discovery via TMDB, and an admin panel to control the homepage content.

## Features

- Beautiful, playful OTT landing page UI.
- Movies and series fetched from TMDB (online catalog metadata).
- Search across movies, series, and people.
- Admin panel with password-based login.
- Full homepage content management from admin editor:
  - Site name and tagline
  - Hero message
  - Categories
  - Notices
- Persistent content storage in `data/content.json`.

## Run

```bash
npm install
ADMIN_PASSWORD=your_password TMDB_API_KEY=your_tmdb_api_key npm start
```

Open: http://localhost:3000

## Admin panel

1. Click **Admin Panel**.
2. Enter `ADMIN_PASSWORD`.
3. Edit JSON content and save.

> Default password if not provided: `admin123` (change this in production).

## Notes

- Without `TMDB_API_KEY`, the app runs in demo mode with placeholder content.
- This project intentionally uses a lightweight architecture (Node.js HTTP server + static frontend) for easy extension.
