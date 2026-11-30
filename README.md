# Life Admins: high-fidelity prototype (T4)

**Live prototype:** https://akashshetty1997.github.io/life-admins/

Interactive web prototype for the Life Admins household app (Team 13). Frontend only: React + TypeScript + Tailwind. All data lives in the browser (localStorage); there is no backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build in dist/
```

Demo accounts: `ratan@apt3b.com`, `akash@apt3b.com`, `skandhan@apt3b.com`, password `lifeadmins`.
The demo date is fixed to Tue, Nov 17, 2026 to match the wireframes.

## Where things are

| Path | What |
|---|---|
| `src/store/app.ts` | All app state + actions (login, activities, swaps), saved to localStorage |
| `src/lib/schedule.ts` | Recurrence + turn rotation logic |
| `src/lib/swaps.ts` | Swap request status, validation, notifications |
| `src/components/` | Reusable UI components (see `#/components` in the app) |
| `src/screens/` | One file per screen |
| `src/data/seed.ts` | Demo roommates and activities |

Prototype controls (switch roommate, move the date, reset data) are in the side panel on desktop, or the "Demo" tab on narrow screens.

## Deploy

Every push to `main` builds and publishes to GitHub Pages (`.github/workflows/deploy.yml`). Data is per browser, so a fresh visitor always starts from the demo seed.
