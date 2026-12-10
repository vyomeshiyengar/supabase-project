// Runs the migration in an in-memory Postgres and checks expiry dates and RLS.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()
// Minimal stand-ins for what Supabase provides.
await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql as
    $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  create publication supabase_realtime;
`)
await db.exec(readFileSync('supabase/migrations/20261210000000_fridge.sql', 'utf8'))

const alice = '00000000-0000-0000-0000-00000000000a'
const bob = '00000000-0000-0000-0000-00000000000b'
await db.exec(`insert into auth.users values ('${alice}'), ('${bob}'); set role authenticated; set test.uid = '${alice}';`)

const { rows: [milk] } = await db.query(`
  insert into fridge_items (food_id, name, purchased_on)
  select id, name, date '2026-12-10' from food_catalog where name = 'Milk'
  returning shelf_life_days, expires_on::text`)
assert.deepEqual(milk, { shelf_life_days: 7, expires_on: '2026-12-17' })

const { rows: [frozen] } = await db.query(`
  insert into fridge_items (food_id, name, location)
  select id, name, 'freezer' from food_catalog where name = 'Milk' returning shelf_life_days`)
assert.equal(frozen.shelf_life_days, 90)

await db.exec(`set test.uid = '${bob}'`)
assert.equal((await db.query('select * from fridge_items')).rows.length, 0, 'bob sees nothing of alice')
assert.equal((await db.query(`update fridge_items set status = 'eaten'`)).affectedRows, 0)
await assert.rejects(db.query(`insert into fridge_items (user_id, name) values ('${alice}', 'sneaky')`), /row-level security/)

console.log('Database checks passed')

// Photo limit: 10 a day per person, table itself unreadable.
await db.exec(`reset role`)
await db.exec(readFileSync('supabase/migrations/20261210180000_photo_limit.sql', 'utf8'))
await db.exec(`set role authenticated; set test.uid = '${alice}'`)
const take = async () => (await db.query('select take_photo_credit() as ok')).rows[0].ok
for (let i = 0; i < 10; i++) assert.equal(await take(), true)
assert.equal(await take(), false, '11th photo is refused')
await assert.rejects(db.query('delete from photo_checks'), /permission denied|row-level/).catch(async () => {
  assert.equal(await take(), false, 'cannot reset your own limit')
})
console.log('Photo limit checks passed')
