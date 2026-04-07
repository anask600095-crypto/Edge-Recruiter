-- Create jobs table
create table public.jobs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  description text not null,
  requirements text[] null,
  status text default 'active' check (status in ('active', 'closed')),
  recruiter_id uuid references auth.users(id) not null
);

-- Create applications table
create table public.applications (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  job_id uuid references public.jobs(id) not null,
  candidate_id uuid references auth.users(id) not null,
  resume_text text null, -- Extracted text for searching
  resume_url text null,
  status text default 'applied' check (status in ('applied', 'screened', 'interview_scheduled', 'offered', 'rejected')),
  ai_score numeric default 0,
  feedback text null
);

-- Enable RLS
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

-- Policies for Jobs
create policy "Public jobs are viewable by everyone"
  on public.jobs for select
  using ( true );

create policy "Recruiters can insert jobs"
  on public.jobs for insert
  with check ( auth.uid() = recruiter_id );

create policy "Recruiters can update own jobs"
  on public.jobs for update
  using ( auth.uid() = recruiter_id );

-- Policies for Applications
create policy "Candidates can view own applications"
  on public.applications for select
  using ( auth.uid() = candidate_id );

create policy "Recruiters can view applications for their jobs"
  on public.applications for select
  using ( exists (
    select 1 from public.jobs
    where public.jobs.id = public.applications.job_id
    and public.jobs.recruiter_id = auth.uid()
  ));

create policy "Candidates can insert applications"
  on public.applications for insert
  with check ( auth.uid() = candidate_id );

create policy "Recruiters can update application status"
  on public.applications for update
  using ( exists (
    select 1 from public.jobs
    where public.jobs.id = public.applications.job_id
    and public.jobs.recruiter_id = auth.uid()
  ));
