# Virtual Fridge 🧊

Eat it before it goes bad. Click the fridge open and see everything you have, sorted by how many days it has left.

Built at Supabase Builder Day, Toronto.

## How it works
- Pick a food and the day you bought it. The expiry date comes from a catalog of typical shelf lives (fridge, freezer or pantry), and you can override it.
- Or name the food and add a photo: Claude estimates the days left, or says it isn't possible.
- Mark things as used (✓) or thrown out (🗑).
- Add friends with a six-character code and compare streaks of days without wasted food.
- Try the sample fridge without signing in, or start your own in one click.

## Supabase
- **Database:** `food_catalog` and `fridge_items`. `expires_on` is a generated column, and a trigger fills in the shelf life.
- **Edge Function + Claude:** one photo of your fridge adds everything in it (and single-food freshness estimates).
- **Auth:** anonymous sign-in, optionally saved with a nickname and password (no email).
- **Row Level Security:** each person can only see and change their own fridge.
- **Edge Functions:** `estimate-freshness` sends the photo to Claude Haiku 5.5. Limited to 10 a day per person and 200 in total.
- **Realtime:** changes appear on every device signed into the same fridge.

## Setup
1. Create a Supabase project and run `supabase/migrations/20261210000000_fridge.sql` in the SQL editor.
2. Enable **Authentication → Sign In / Providers → Allow anonymous sign-ins**.
3. Turn **Confirm email** off under **Authentication → Sign In / Providers → Email** (nicknames have no inbox).
4. Copy `.env.example` to `.env.local` and fill it in.
5. `npm install && npm run dev`

## Photo estimates
1. Run `supabase/migrations/20261210180000_photo_limit.sql` in the SQL editor.
2. Deploy `supabase/functions/estimate-freshness` as an Edge Function with that name.
3. Add the secret `ANTHROPIC_API_KEY` under Edge Functions → Secrets.

## Leaderboard
Run `supabase/migrations/20261210181500_leaderboard.sql` in the SQL editor.

## Deploy
Import the repo at [vercel.com/new](https://vercel.com/new). Vercel detects Vite, so no build settings are needed. Provide the two values from `.env.example` as environment variables (or in a committed `.env.production`).

`npm test` checks the schema, expiry dates and security rules in an in-memory Postgres.

Shelf lives are rough estimates, not food safety advice.
