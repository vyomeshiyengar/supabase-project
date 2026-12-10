# Virtual Fridge 🧊

Eat it before it goes bad. Click the fridge open and see everything you have, sorted by how many days it has left.

Built at Supabase Builder Day, Toronto.

## How it works
- Pick a food and the day you bought it. The expiry date comes from a catalog of typical shelf lives (fridge, freezer or pantry), and you can override it.
- Mark things as used (✓) or thrown out (🗑).
- Try the sample fridge without signing in, or start your own in one click.

## Supabase
- **Database:** `food_catalog` and `fridge_items`. `expires_on` is a generated column, and a trigger fills in the shelf life.
- **Auth:** anonymous sign-in, optionally upgraded to an email link.
- **Row Level Security:** each person can only see and change their own fridge.
- **Realtime:** changes appear on every device signed into the same fridge.

## Setup
1. Create a Supabase project and run `supabase/migrations/20261210000000_fridge.sql` in the SQL editor.
2. Enable **Authentication → Sign In / Providers → Allow anonymous sign-ins**.
3. Set your app's address under **Authentication → URL Configuration** (needed for email links).
4. Copy `.env.example` to `.env.local` and fill it in.
5. `npm install && npm run dev`

## Deploy
Import the repo at [vercel.com/new](https://vercel.com/new). Vercel detects Vite, so no build settings are needed. Provide the two values from `.env.example` as environment variables (or in a committed `.env.production`).

`npm test` checks the schema, expiry dates and security rules in an in-memory Postgres.

Shelf lives are rough estimates, not food safety advice.
