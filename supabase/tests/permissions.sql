-- Run after the migration in the SQL Editor. Does not retain records.
begin;
do $$ begin
  if has_table_privilege('anon','public.enquiries','SELECT') or
     has_table_privilege('anon','public.customers','SELECT') or
     has_column_privilege('authenticated','public.enquiries','customer_id','UPDATE') then
    raise exception 'Unexpected CRM grants';
  end if;
end $$;
set local role anon;
select public.submit_enquiry('Synthetic test', '000000000000000', 'Demo steel', 'Demo area', '', '', 'quotation', true);
reset role;
do $$ begin
  if not exists (select 1 from public.enquiries e join public.customers c on c.id=e.customer_id where c.phone='000000000000000' and e.status='new') then
    raise exception 'Synthetic enquiry did not persist in transaction';
  end if;
end $$;
rollback;
