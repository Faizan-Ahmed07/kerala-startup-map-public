-- Kerala Startup Map: database setup. Run once in the Supabase SQL editor (or any Postgres 15+).
-- Schema only: no data. See DATA_TERMS.md for where listings may come from.

create table public.listings (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  name text not null,
  city text,
  district text not null,
  sector text,
  stage text default '',
  funding_mn numeric,
  founded int,
  type text default 'Startup',
  lat double precision,
  lng double precision,
  place text,
  address text,
  website text,
  careers text,
  linkedin text,
  ats text,
  slug text,
  hiring boolean default false,
  internship boolean default false,
  logo_url text,
  description text,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  -- Where the listing comes from. Public listings must have an https source_url.
  source_name text,
  source_url text,
  -- Kerala Startup Mission profile (set by the KSUM importer)
  ksum_uid text,
  ksum_profile_url text unique,
  ksum_verified_at timestamptz,
  ksum_checked_at timestamptz,
  -- Evidence for a confirmed pin
  location_verified_at timestamptz,
  location_source_url text,
  operating_since date,
  operating_since_source_url text,
  activity_evidence_date date,
  activity_source_url text,
  -- Approximate pin placed from the address: 1 = street level, 2 = area level
  geo_approx smallint check (geo_approx in (1, 2)),
  unique (name, district),
  constraint listings_ksum_verification check (
    (ksum_profile_url is null and ksum_verified_at is null and ksum_uid is null)
    or (ksum_profile_url is not null
      and ksum_profile_url ~ '^https://startups[.]startupmission[.]in/startups/[A-Za-z0-9-]+$'
      and ksum_verified_at is not null and type is not distinct from 'Startup')
  ),
  constraint listings_location_evidence_check check (
    (location_verified_at is null and location_source_url is null)
    or (location_verified_at is not null and location_source_url is not null
      and location_source_url ~ '^https://'
      and nullif(trim(address), '') is not null
      and lat between 8 and 13 and lng between 74 and 78)
  ),
  constraint listings_activity_evidence_check check (
    (operating_since is null and operating_since_source_url is null
      or operating_since is not null and operating_since_source_url is not null and operating_since_source_url ~ '^https://')
    and (activity_evidence_date is null and activity_source_url is null
      or activity_evidence_date is not null and activity_source_url is not null and activity_source_url ~ '^https://')
    and (operating_since is null or activity_evidence_date is null or activity_evidence_date >= operating_since)
  )
);
create unique index listings_ksum_uid_key on public.listings (upper(ksum_uid)) where ksum_uid is not null;

create table public.jobs (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  listing_id bigint references public.listings(id) on delete set null,
  company text not null,
  title text not null,
  location text,
  url text,
  kind text default 'Job',
  posted_at date,
  source text,
  status text default 'approved',
  last_seen date,
  unique (company, title, url)
);

-- Claims, job submissions, feedback and new-startup requests wait here for a human to review them.
create table public.startup_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('startup', 'feedback', 'claim', 'job')),
  name text,
  district text,
  sector text,
  ksum_uid text,
  work_email text,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz,
  listing_id bigint references public.listings(id) on delete set null,
  payload jsonb,
  constraint startup_requests_required_fields check (
    (kind = 'startup' and name is not null and district is not null and ksum_uid is not null and work_email is not null)
    or (kind = 'feedback' and note is not null)
    or (kind in ('claim', 'job') and listing_id is not null and work_email is not null and payload is not null)
  )
);
create unique index startup_requests_pending_key
  on public.startup_requests (upper(ksum_uid), lower(work_email))
  where kind = 'startup' and status = 'pending';

-- Row level security: visitors can only read approved rows. All writes use the server-side service key.
alter table public.listings enable row level security;
alter table public.jobs enable row level security;
alter table public.startup_requests enable row level security;
create policy "public read approved" on public.listings for select using (status = 'approved');
create policy "public read approved jobs" on public.jobs for select using (status = 'approved');

revoke all on public.listings, public.jobs, public.startup_requests from anon, authenticated;
grant select on public.listings, public.jobs to anon, authenticated;
grant select, insert, update on public.startup_requests to service_role;

-- Approve or reject a claim or a job submission (called by the admin page).
create function public.review_request(request_id bigint, decision text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  r public.startup_requests%rowtype;
  p jsonb;
  listing public.listings%rowtype;
begin
  select * into r from public.startup_requests where id = request_id for update;
  if not found or r.status <> 'pending' then
    raise exception 'Request has already been reviewed or does not exist';
  end if;

  if decision = 'approve' then
    p := r.payload;
    select * into listing from public.listings where id = r.listing_id and status = 'approved';
    if not found then raise exception 'Listing not found'; end if;

    if r.kind = 'claim' then
      update public.listings set
        description = coalesce(nullif(left(p->>'description', 600), ''), description),
        website  = coalesce(case when p->>'website'  ~ '^https://[^[:space:]]+$' then p->>'website'  end, website),
        careers  = coalesce(case when p->>'careers'  ~ '^https://[^[:space:]]+$' then p->>'careers'  end, careers),
        linkedin = coalesce(case when p->>'linkedin' ~ '^https://[^[:space:]]+$' then p->>'linkedin' end, linkedin)
      where id = r.listing_id;
    elsif r.kind = 'job' then
      if p->>'url' !~ '^https://[^[:space:]]+$' or nullif(trim(p->>'title'), '') is null then
        raise exception 'Job needs a title and an https link';
      end if;
      insert into public.jobs (listing_id, company, title, location, url, kind, posted_at, source, status, last_seen)
      values (r.listing_id, listing.name, left(p->>'title', 140), left(p->>'location', 100), p->>'url',
        case when p->>'jobKind' = 'Internship' then 'Internship' else 'Job' end,
        current_date, 'submitted', 'approved', null)
      on conflict (company, title, url) do nothing;
      update public.listings set hiring = true,
        internship = coalesce(internship, false) or p->>'jobKind' = 'Internship'
      where id = r.listing_id;
    else
      raise exception 'Use the KSUM review for new startups';
    end if;
  elsif decision is distinct from 'reject' then
    raise exception 'Invalid review decision';
  end if;

  update public.startup_requests
    set status = case when decision = 'approve' then 'approved' else 'rejected' end, reviewed_at = now()
    where id = request_id;
end;
$$;
revoke all on function public.review_request(bigint, text) from public, anon, authenticated;
grant execute on function public.review_request(bigint, text) to service_role;

-- Approve or reject a new-startup request after checking its Kerala Startup Mission profile.
create function public.review_ksum_request(
  request_id bigint, decision text, profile_url text default null,
  verified_name text default null, verified_district text default null, verified_sector text default null
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  submission public.startup_requests%rowtype;
begin
  select * into submission from public.startup_requests where id = request_id for update;
  if not found or submission.status <> 'pending' then
    raise exception 'Request has already been reviewed or does not exist';
  end if;

  if decision = 'approve' then
    if submission.kind <> 'startup'
      or profile_url is null
      or profile_url !~ '^https://startups[.]startupmission[.]in/startups/[A-Za-z0-9-]+$'
      or nullif(trim(verified_name), '') is null
      or nullif(trim(verified_district), '') is null then
      raise exception 'Confirm the startup details against its official KSUM profile';
    end if;

    insert into public.listings (name, district, sector, type, status, ksum_uid, ksum_profile_url, ksum_verified_at, source_name, source_url)
    values (verified_name, verified_district, nullif(verified_sector, ''), 'Startup', 'approved', submission.ksum_uid, profile_url, now(), 'Kerala Startup Mission', profile_url)
    on conflict (name, district) do update set
      sector = coalesce(excluded.sector, listings.sector),
      type = 'Startup', status = 'approved',
      ksum_uid = excluded.ksum_uid, ksum_profile_url = excluded.ksum_profile_url, ksum_verified_at = excluded.ksum_verified_at,
      source_name = coalesce(listings.source_name, excluded.source_name), source_url = coalesce(listings.source_url, excluded.source_url)
    where (listings.ksum_profile_url is null or listings.ksum_profile_url = excluded.ksum_profile_url)
      and (listings.ksum_uid is null or upper(listings.ksum_uid) = upper(excluded.ksum_uid));

    if not found then
      raise exception 'A different KSUM profile already uses this name and district';
    end if;
  elsif decision <> 'reject' or decision is null then
    raise exception 'Invalid review decision';
  end if;

  update public.startup_requests
    set status = case when decision = 'approve' then 'approved' else 'rejected' end, reviewed_at = now()
    where id = request_id;
end;
$$;
revoke all on function public.review_ksum_request(bigint, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.review_ksum_request(bigint, text, text, text, text, text) to service_role;
