create table public.crm_staff (user_id uuid primary key references auth.users on delete cascade, role text not null check (role in ('staff','admin')));
alter table public.crm_staff enable row level security;
revoke all on public.crm_staff from anon, authenticated;
grant select on public.crm_staff to authenticated;
create policy own_membership on public.crm_staff for select to authenticated using (user_id = (select auth.uid()));
create function public.is_crm_staff() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.crm_staff where user_id = (select auth.uid()));
$$;
revoke all on function public.is_crm_staff() from public;
grant execute on function public.is_crm_staff() to authenticated;
create table public.customers (
 id uuid primary key default gen_random_uuid(), legacy_id text unique,
 name text not null check(length(trim(name)) between 1 and 100), phone text not null unique check(phone ~ '^[0-9]{8,15}$')
);
create table public.enquiries (
 id uuid primary key default gen_random_uuid(), legacy_id text unique,
 customer_id uuid not null references public.customers, created_at timestamptz not null default now(),
 material text not null check(length(trim(material)) between 1 and 100), area text not null check(length(trim(area)) between 1 and 150),
 quantity text not null default '' check(length(quantity)<=100), message text not null default '' check(length(message)<=2000),
 kind text not null check(kind in ('quotation','pickup','industrial')), consent boolean not null check(consent),
 status text not null default 'new' check(status in ('new','contacted','qualified','closed')),
 staff_notes text not null default '' check(length(staff_notes)<=5000)
);
create index enquiries_customer on public.enquiries(customer_id);
create table public.quotations (
 id uuid primary key default gen_random_uuid(), legacy_id text unique,
 enquiry_id uuid not null references public.enquiries, amount numeric(12,2) not null check(amount >= 0),
 status text not null default 'draft' check(status in ('draft','sent','accepted','declined')),
 created_at timestamptz not null default now()
);
create index quotations_enquiry on public.quotations(enquiry_id);
alter table public.customers enable row level security;
alter table public.enquiries enable row level security;
alter table public.quotations enable row level security;
revoke all on public.customers, public.enquiries, public.quotations from anon, authenticated;
grant select on public.customers, public.enquiries, public.quotations to authenticated;
grant update(status,staff_notes) on public.enquiries to authenticated;
grant insert(enquiry_id,amount), update(status) on public.quotations to authenticated;
create policy customer_read on public.customers for select to authenticated using ((select public.is_crm_staff()));
create policy enquiry_read on public.enquiries for select to authenticated using ((select public.is_crm_staff()));
create policy enquiry_update on public.enquiries for update to authenticated using ((select public.is_crm_staff())) with check ((select public.is_crm_staff()));
create policy quote_read on public.quotations for select to authenticated using ((select public.is_crm_staff()));
create policy quote_create on public.quotations for insert to authenticated with check ((select public.is_crm_staff()));
create policy quote_update on public.quotations for update to authenticated using ((select public.is_crm_staff())) with check ((select public.is_crm_staff()));
create function public.submit_enquiry(p_name text,p_phone text,p_material text,p_area text,p_quantity text,p_message text,p_kind text,p_consent boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid; eid uuid; normalized text;
begin
 if p_phone is null or p_phone !~ '^\+?[0-9 ()-]{8,22}$' then raise exception 'Invalid phone'; end if;
 normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');
 insert into public.customers(name,phone) values(trim(p_name),normalized)
 on conflict(phone) do nothing returning id into cid;
 if cid is null then select id into cid from public.customers where phone=normalized; end if;
 insert into public.enquiries(customer_id,material,area,quantity,message,kind,consent)
 values(cid,trim(p_material),trim(p_area),p_quantity,p_message,p_kind,p_consent) returning id into eid;
 return eid;
end;
$$;
revoke all on function public.submit_enquiry(text,text,text,text,text,text,text,boolean) from public;
grant execute on function public.submit_enquiry(text,text,text,text,text,text,text,boolean) to anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('crm-files','crm-files',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']);
create policy crm_file_read on storage.objects for select to authenticated using (bucket_id='crm-files' and (select public.is_crm_staff()));
create policy crm_file_upload on storage.objects for insert to authenticated with check (bucket_id='crm-files' and (select public.is_crm_staff()));
create policy crm_file_delete on storage.objects for delete to authenticated using (bucket_id='crm-files' and (select public.is_crm_staff()));
alter publication supabase_realtime add table public.enquiries;
