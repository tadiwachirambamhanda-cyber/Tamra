-- Helpers live in a schema that PostgREST does not expose. SECURITY DEFINER so they can read
-- profiles without recursing into its own RLS; search_path is fixed.
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;

create or replace function app_private.user_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where user_id = (select auth.uid())
$$;
create or replace function app_private.is_cfo() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'finance' and is_cfo from public.profiles where user_id = (select auth.uid())), false)
$$;
revoke all on function app_private.user_role() from public, anon;
revoke all on function app_private.is_cfo() from public, anon;
grant execute on function app_private.user_role() to authenticated;
grant execute on function app_private.is_cfo() to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'crm_owners','crm_companies','crm_contacts','crm_deals',
    'erp_suppliers','erp_customers','erp_products','erp_sales_orders','erp_purchase_orders',
    'fin_invoices','fin_payments','fin_bills','fin_pnl_monthly','fin_employees',
    'mkt_campaigns','mkt_insights_daily','sales_targets','teams_channels','teams_messages',
    'sync_runs','profiles'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate on public.%I from authenticated', t);
  end loop;
end $$;

-- Domain rules; keep identical to lib/permissions.ts.
create policy crm_read on public.crm_owners for select to authenticated using ((select app_private.user_role()) in ('ceo','sales'));
create policy crm_read on public.crm_companies for select to authenticated using ((select app_private.user_role()) in ('ceo','sales'));
create policy crm_read on public.crm_contacts for select to authenticated using ((select app_private.user_role()) in ('ceo','sales'));
create policy crm_read on public.crm_deals for select to authenticated using ((select app_private.user_role()) in ('ceo','sales'));
create policy targets_read on public.sales_targets for select to authenticated using ((select app_private.user_role()) in ('ceo','sales'));

create policy erp_read on public.erp_suppliers for select to authenticated using ((select app_private.user_role()) in ('ceo','operations'));
create policy erp_read on public.erp_customers for select to authenticated using ((select app_private.user_role()) in ('ceo','operations'));
create policy erp_read on public.erp_products for select to authenticated using ((select app_private.user_role()) in ('ceo','operations'));
create policy erp_read on public.erp_sales_orders for select to authenticated using ((select app_private.user_role()) in ('ceo','operations'));
create policy erp_read on public.erp_purchase_orders for select to authenticated using ((select app_private.user_role()) in ('ceo','operations'));

create policy fin_read on public.fin_invoices for select to authenticated using ((select app_private.user_role()) in ('ceo','finance'));
create policy fin_read on public.fin_payments for select to authenticated using ((select app_private.user_role()) in ('ceo','finance'));
create policy fin_read on public.fin_bills for select to authenticated using ((select app_private.user_role()) in ('ceo','finance'));
create policy fin_read on public.fin_pnl_monthly for select to authenticated using ((select app_private.user_role()) in ('ceo','finance'));
create policy payroll_cfo_only on public.fin_employees for select to authenticated using ((select app_private.is_cfo()));

create policy mkt_read on public.mkt_campaigns for select to authenticated using ((select app_private.user_role()) in ('ceo','marketing'));
create policy mkt_read on public.mkt_insights_daily for select to authenticated using ((select app_private.user_role()) in ('ceo','marketing'));

create policy teams_channels_read on public.teams_channels for select to authenticated using (
  (select app_private.user_role()) = 'ceo'
  or (id = 'chn-sales' and (select app_private.user_role()) = 'sales')
  or (id = 'chn-operations' and (select app_private.user_role()) = 'operations')
  or (id = 'chn-finance' and (select app_private.user_role()) = 'finance'));
create policy teams_messages_read on public.teams_messages for select to authenticated using (
  (select app_private.user_role()) = 'ceo'
  or (channel_id = 'chn-sales' and (select app_private.user_role()) = 'sales')
  or (channel_id = 'chn-operations' and (select app_private.user_role()) = 'operations')
  or (channel_id = 'chn-finance' and (select app_private.user_role()) = 'finance'));

create policy sync_runs_ceo on public.sync_runs for select to authenticated using ((select app_private.user_role()) = 'ceo');
create policy profiles_self on public.profiles for select to authenticated using (user_id = (select auth.uid()));
