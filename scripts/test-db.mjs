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

// Leaderboard: streaks, friends and privacy.
await db.exec(`reset role`)
await db.exec(readFileSync('supabase/migrations/20261210181500_leaderboard.sql', 'utf8'))
const as = (id) => db.exec(`set role authenticated; set test.uid = '${id}'`)
const board = async () => (await db.query('select * from leaderboard()')).rows
await db.exec(`reset role; delete from fridge_items`)
// Alice: first item 10 days ago, nothing wasted. Bob: threw something out 3 days ago.
await db.exec(`
  insert into fridge_items (user_id, name, shelf_life_days, created_at) values ('${alice}', 'Eggs', 400, now() - interval '10 days');
  insert into fridge_items (user_id, name, shelf_life_days, created_at, status, resolved_at)
    values ('${bob}', 'Milk', 400, now() - interval '10 days', 'tossed', now() - interval '3 days');
`)
await as(alice); await db.query(`select set_nickname('Alice')`)
await as(bob); await db.query(`select set_nickname('Bob')`)
assert.equal((await board()).length, 1, 'strangers are not on your board')
const code = (await board())[0].code
await as(alice); await db.query('select add_friend($1)', [code.toLowerCase()])
assert.deepEqual((await board()).map((r) => [r.nickname, r.streak, r.is_me]), [['Alice', 10, true], ['Bob', 3, false]])
assert.deepEqual(Object.keys((await board())[0]), ['nickname', 'code', 'is_me', 'streak', 'added_days_ago'])
await assert.rejects(db.query(`select add_friend('NOPE00')`), /No one has that code/)
await assert.rejects(db.query('select * from profiles').then((r) => { if (!r.rows.length) throw new Error('hidden') }), /hidden|permission/)
// Adding food that is already past its date does not break a streak; letting food expire does.
await db.query(`insert into fridge_items (name, purchased_on, shelf_life_days) values ('Old', current_date - 9, 1)`)
assert.equal((await board())[0].streak, 10)
await db.exec(`reset role; update fridge_items set created_at = now() - interval '10 days' where name = 'Old'`)
await as(alice)
await db.exec(`reset role; update fridge_items set purchased_on = current_date - 3, shelf_life_days = 1 where name = 'Eggs'`)
await as(alice)
assert.equal((await board()).find((r) => r.is_me).streak, 0)
await db.query('select remove_friend($1)', [code])
assert.equal((await board()).length, 1)
console.log('Leaderboard checks passed')
