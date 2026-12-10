-- Virtual Fridge: shared food catalog + one private fridge per user.

create table public.food_catalog (
  id           int generated always as identity primary key,
  name         text not null unique,
  emoji        text not null,
  category     text not null,
  -- Rough days each food stays good. null = not recommended there.
  fridge_days  int,
  freezer_days int,
  pantry_days  int
);

create table public.fridge_items (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_id         int references public.food_catalog (id),
  name            text not null check (char_length(trim(name)) between 1 and 60),
  emoji           text not null default '🍽️' check (char_length(emoji) <= 8),
  location        text not null default 'fridge' check (location in ('fridge', 'freezer', 'pantry')),
  purchased_on    date not null default current_date,
  shelf_life_days int not null check (shelf_life_days between 0 and 3650),
  expires_on      date generated always as (purchased_on + shelf_life_days) stored,
  status          text not null default 'active' check (status in ('active', 'eaten', 'tossed')),
  resolved_at     timestamptz,
  created_at      timestamptz not null default now()
);

create index fridge_items_user_expiry on public.fridge_items (user_id, status, expires_on);

-- If the client does not send a shelf life, take it from the catalog (else 7 days).
create function public.set_shelf_life() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.shelf_life_days is null then
    select case new.location
             when 'freezer' then c.freezer_days
             when 'pantry'  then c.pantry_days
             else c.fridge_days
           end
      into new.shelf_life_days
      from public.food_catalog c
     where c.id = new.food_id;
    new.shelf_life_days := coalesce(new.shelf_life_days, 7);
  end if;
  return new;
end $$;

create trigger fridge_items_shelf_life
  before insert on public.fridge_items
  for each row execute function public.set_shelf_life();

-- Row Level Security: everyone reads the catalog, you only touch your own food.
alter table public.food_catalog enable row level security;
alter table public.fridge_items enable row level security;

create policy "catalog is readable" on public.food_catalog
  for select to anon, authenticated using (true);

create policy "read own items" on public.fridge_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own items" on public.fridge_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own items" on public.fridge_items
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own items" on public.fridge_items
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select on public.food_catalog to anon, authenticated;
grant select, insert, update, delete on public.fridge_items to authenticated;

-- Realtime: changes show up on every device signed into the same fridge.
alter publication supabase_realtime add table public.fridge_items;

insert into public.food_catalog (name, emoji, category, fridge_days, freezer_days, pantry_days) values
  ('Milk','🥛','Dairy',7,90,null),
  ('Oat milk','🥛','Dairy',8,null,180),
  ('Yogurt','🥣','Dairy',14,60,null),
  ('Cheddar cheese','🧀','Dairy',28,180,null),
  ('Soft cheese','🧀','Dairy',10,null,null),
  ('Butter','🧈','Dairy',60,270,null),
  ('Cream','🍶','Dairy',7,90,null),
  ('Paneer','🧀','Dairy',5,90,null),
  ('Eggs','🥚','Dairy',28,null,null),
  ('Chicken (raw)','🍗','Meat & fish',2,270,null),
  ('Ground beef','🥩','Meat & fish',2,100,null),
  ('Steak','🥩','Meat & fish',4,270,null),
  ('Bacon','🥓','Meat & fish',7,30,null),
  ('Deli meat','🥪','Meat & fish',4,45,null),
  ('Fish (raw)','🐟','Meat & fish',2,120,null),
  ('Shrimp','🦐','Meat & fish',2,150,null),
  ('Tofu','🍱','Protein',5,150,null),
  ('Hummus','🫘','Prepared',7,null,null),
  ('Leftovers','🍲','Prepared',4,90,null),
  ('Cooked rice','🍚','Prepared',4,180,null),
  ('Pizza (leftover)','🍕','Prepared',4,60,null),
  ('Soup','🥣','Prepared',4,120,null),
  ('Salsa','🥫','Prepared',10,60,null),
  ('Pasta sauce (opened)','🥫','Prepared',7,120,null),
  ('Lettuce','🥬','Vegetables',7,null,null),
  ('Spinach','🥬','Vegetables',5,300,null),
  ('Broccoli','🥦','Vegetables',7,300,null),
  ('Carrots','🥕','Vegetables',28,300,5),
  ('Cucumber','🥒','Vegetables',7,null,null),
  ('Bell pepper','🫑','Vegetables',10,300,null),
  ('Tomatoes','🍅','Vegetables',10,60,5),
  ('Mushrooms','🍄','Vegetables',7,null,null),
  ('Onions','🧅','Vegetables',60,null,30),
  ('Potatoes','🥔','Vegetables',null,null,35),
  ('Garlic','🧄','Vegetables',null,null,90),
  ('Corn','🌽','Vegetables',3,240,null),
  ('Herbs (fresh)','🌿','Vegetables',7,150,null),
  ('Apples','🍎','Fruit',35,240,7),
  ('Bananas','🍌','Fruit',7,90,5),
  ('Strawberries','🍓','Fruit',5,240,null),
  ('Blueberries','🫐','Fruit',10,240,null),
  ('Grapes','🍇','Fruit',10,300,null),
  ('Oranges','🍊','Fruit',28,null,7),
  ('Lemons','🍋','Fruit',28,120,7),
  ('Avocado','🥑','Fruit',5,120,4),
  ('Mango','🥭','Fruit',6,240,5),
  ('Bread','🍞','Bakery',10,90,5),
  ('Tortillas','🫓','Bakery',28,180,7),
  ('Juice (opened)','🧃','Drinks',8,240,null),
  ('Ice cream','🍨','Frozen',null,60,null);
