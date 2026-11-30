# Life Admins: high-fidelity prototype (T4)

**Live prototype:** https://life-admins.vercel.app

Interactive web prototype for the Life Admins household app (Team 13). Frontend only: React + TypeScript + Tailwind. All data lives in the browser (localStorage); there is no backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build in dist/
```

Demo accounts: `ratan@apt3b.com`, `akash@apt3b.com`, `skandhan@apt3b.com`, password `lifeadmins`.
The demo household is generated around today's date: Ratan sweeps the kitchen today, Akash has the bathroom tomorrow, Skandhan has trash the day after.

## Where things are

| Path | What |
|---|---|
| `src/store/app.ts` | All app state + actions (login, activities, swaps), saved to localStorage |
| `src/lib/schedule.ts` | Recurrence + turn rotation logic |
| `src/lib/swaps.ts` | Swap request status, validation, notifications |
| `src/components/` | Reusable UI components (see `#/components` in the app) |
| `src/screens/` | One file per screen |
| `src/data/seed.ts` | Demo roommates and activities |

To test both sides of a swap on one device, use **Switch account** in the account menu (sidebar on desktop, Account tab on phones). The same menu has **Reset demo data**.

Layout: sidebar navigation on tablet/desktop, bottom tab bar on phones.

## Deploy

Hosted on Vercel (project `life-admins`, Vite preset). To publish manually: `npx vercel deploy --prod`. Data is per browser, so a fresh visitor always starts from the demo seed.
