# Life Admins: high-fidelity prototype (T4)

**Live prototype:** https://life-admins.vercel.app

Interactive web prototype for the Life Admins household app (Team 13). Frontend only: React + TypeScript + Tailwind. All data lives in the browser (localStorage); there is no backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build in dist/
```

Demo accounts (type them on the login screen; they aren't shown in the app): `ratan@apt3b.com`, `akash@apt3b.com`, `skandhan@apt3b.com`, password `lifeadmins`.
The demo household is generated around today's date: Ratan sweeps the kitchen today, Akash has the bathroom tomorrow, Skandhan has trash the day after. It also has three shared bills (Internet, Electricity, Groceries) and one payment, so Ratan starts out owing $18.34.

New accounts can start their own household or join one. After sign-up you pick **Create a household** (you get a 6-letter code, shown on the Household page) or **Join with a code**. The demo household's code is `APT3B8`. Someone invited by email joins that household as soon as they sign up with that email. Each household has its own chores, swaps and bills. Everything is still stored in one browser, so test roommates in the same browser with Switch account or Log out.

## Where things are

| Path | What |
|---|---|
| `src/store/app.ts` | All app state + actions (login, activities, swaps, bills), saved to localStorage |
| `src/lib/schedule.ts` | Recurrence + turn rotation logic |
| `src/lib/swaps.ts` | Swap request status and validation |
| `src/lib/bills.ts` | Money parsing, even/exact splits, balances, bill validation |
| `src/lib/notices.ts` | Inbox, bell badge and push banner for swaps and bills |
| `src/components/` | Reusable UI components (see `#/components` in the app) |
| `src/screens/` | One file per screen |
| `src/data/seed.ts` | Demo roommates, activities and bills |

To test both sides of a swap or a bill on one device, use **Switch account** in the account menu (sidebar on desktop, Account tab on phones). The same menu has **Reset demo data**.

Layout: sidebar navigation on tablet/desktop, bottom tab bar on phones.

## Deploy

Hosted on Vercel (project `life-admins`, Vite preset). To publish manually: `npx vercel deploy --prod`. Data is per browser, so a fresh visitor always starts from the demo seed.
