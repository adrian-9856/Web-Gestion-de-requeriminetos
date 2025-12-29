-- Create a table for public profiles (if it doesn't exist)
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  full_name text,
  avatar_url text,
  website text,
  role text default 'Client', 

  constraint username_length check (char_length(username) >= 3)
);

-- Set up Row Level Security (RLS)
alter table public.profiles enable row level security;

-- Drop existing policies to avoid "already exists" errors
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
drop policy if exists "Users can insert their own profile." on public.profiles;
drop policy if exists "Users can update own profile." on public.profiles;

create policy "Public profiles are viewable by everyone."
  on public.profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on public.profiles for insert
  with check ( (select auth.uid()) = id );

create policy "Users can update own profile."
  on public.profiles for update
  using ( (select auth.uid()) = id );

-- Create a table for requirements (if it doesn't exist)
create table if not exists public.requirements (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  description text,
  priority text,
  status text default 'Draft',
  category text,
  author_id uuid references public.profiles(id) not null,
  assignee_id uuid references public.profiles(id),
  compliance_score numeric default 0
);

-- RLS for requirements
alter table public.requirements enable row level security;

-- Drop existing policies for requirements
drop policy if exists "Requirements are viewable by everyone." on public.requirements;
drop policy if exists "Authenticated users can create requirements." on public.requirements;
drop policy if exists "Users can update their own requirements." on public.requirements;

create policy "Requirements are viewable by everyone."
  on public.requirements for select
  using ( true );

create policy "Authenticated users can create requirements."
  on public.requirements for insert
  with check ( (select auth.role()) = 'authenticated' );

create policy "Users can update their own requirements."
  on public.requirements for update
  using ( (select auth.uid()) = author_id );

-- Function to handle new user signup automatically
create or replace function public.handle_new_user()
returns trigger 
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, username)
  values (new.id, new.raw_user_meta_data->>'full_name', 'Client', split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql;

-- Trigger to call the function on signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
