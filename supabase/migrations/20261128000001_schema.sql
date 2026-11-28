-- Tamra mirror tables. Primary keys are the Tamra ids so cross-system joins work.
-- No foreign keys between mirrored tables: sync order must not matter.
create table public.crm_owners (
  id text primary key, first_name text, last_name text, email text, team text,
  archived boolean not null default false, raw jsonb not null
);
create table public.crm_companies (
  id text primary key, name text, industry text, city text, country text, size text,
  owner_id text, lifecycle text, created_at timestamptz, archived boolean not null default false, raw jsonb not null
);
create table public.crm_contacts (
  id text primary key, firstname text, lastname text, email text, jobtitle text,
  company_id text, owner_id text, lifecyclestage text, lead_source text, campaign_id text,
  created_at timestamptz, archived boolean not null default false, raw jsonb not null
);
create table public.crm_deals (
  id text primary key, dealname text, amount numeric(14,2), currency text, dealstage text, pipeline text,
  closedate date, owner_id text, company_id text, contact_id text, campaign_id text, lost_reason text,
  created_at timestamptz, archived boolean not null default false, raw jsonb not null
);
create table public.erp_suppliers (
  id text primary key, name text, country text, currency text, payment_terms_days int, lead_time_days int, raw jsonb not null
);
create table public.erp_customers (
  id text primary key, name text, city text, country text, raw jsonb not null
);
create table public.erp_products (
  sku text primary key, name text, category text, supplier_id text,
  unit_cost_aed numeric(14,2), list_price_aed numeric(14,2), on_hand int, reorder_level int,
  unit_of_measure text, active boolean, incoming_qty int, incoming_eta date,
  cost_history jsonb, raw jsonb not null
);
create table public.erp_sales_orders (
  id text primary key, customer_id text, customer_name text, order_date date, promised_date date, delivered_date date,
  status text, deal_id text, salesperson_id text, lines jsonb,
  amount_untaxed_aed numeric(14,2), amount_tax_aed numeric(14,2), amount_total_aed numeric(14,2), raw jsonb not null
);
create table public.erp_purchase_orders (
  id text primary key, supplier_id text, supplier_name text, order_date date, expected_date date,
  status text, lines jsonb, amount_total_aed numeric(14,2), raw jsonb not null
);
create table public.fin_invoices (
  id text primary key, invoice_number text, type text, contact_id text, contact_name text, reference text,
  date date, due_date date, currency_code text, sub_total numeric(14,2), total_tax numeric(14,2),
  total numeric(14,2), amount_paid numeric(14,2), amount_due numeric(14,2), status text,
  fully_paid_on date, raw jsonb not null
);
create table public.fin_payments (
  id text primary key, invoice_id text, invoice_number text, contact_id text, date date,
  amount numeric(14,2), reference text, payment_type text, raw jsonb not null
);
create table public.fin_bills (
  id text primary key, type text, contact_name text, supplier_id text, reference text, date date, due_date date,
  currency_code text, total numeric(14,2), amount_due numeric(14,2), status text, fully_paid_on date, raw jsonb not null
);
create table public.fin_pnl_monthly (
  month text primary key, month_to_date boolean not null default false, revenue numeric(14,2), cost_of_sales numeric(14,2),
  gross_profit numeric(14,2), salaries numeric(14,2), rent numeric(14,2), marketing numeric(14,2),
  other_operating_expenses numeric(14,2), net_profit numeric(14,2), raw jsonb not null
);
-- Payroll: CEO and CFO only (RLS; see migration 3). Individual salaries live here and nowhere else.
create table public.fin_employees (
  id text primary key, first_name text, last_name text, department text, job_title text, start_date date,
  monthly_salary_aed numeric(14,2), allowances jsonb, status text, raw jsonb not null
);
create table public.mkt_campaigns (
  id text primary key, name text, channel text, objective text, status text,
  start_date date, end_date date, daily_budget_aed numeric(14,2), raw jsonb not null
);
create table public.mkt_insights_daily (
  campaign_id text not null, date date not null, spend_aed numeric(14,2), impressions int, clicks int, leads int,
  primary key (campaign_id, date)
);
create table public.sales_targets (
  owner_id text not null, month text not null, owner_name text, team text, target_aed numeric(14,2),
  primary key (owner_id, month)
);
create table public.teams_channels (
  id text primary key, display_name text, description text
);
create table public.teams_messages (
  id text primary key, channel_id text not null, created_at timestamptz, from_id text, from_name text,
  body text, importance text, raw jsonb not null
);
create table public.sync_runs (
  id bigint generated always as identity primary key,
  source text not null, started_at timestamptz not null default now(), finished_at timestamptz,
  status text not null default 'running' check (status in ('running','ok','error')),
  rows jsonb, error text
);
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('ceo','finance','sales','marketing','operations')),
  is_cfo boolean not null default false
);

create index on public.crm_deals (dealstage);
create index on public.crm_deals (owner_id);
create index on public.crm_deals (campaign_id);
create index on public.crm_deals (company_id);
create index on public.crm_contacts (campaign_id);
create index on public.crm_contacts (company_id);
create index on public.crm_companies (owner_id);
create index on public.erp_sales_orders (customer_id);
create index on public.erp_sales_orders (deal_id);
create index on public.erp_sales_orders (status);
create index on public.erp_purchase_orders (supplier_id);
create index on public.fin_invoices (contact_id);
create index on public.fin_invoices (status, due_date);
create index on public.fin_invoices (date);
create index on public.fin_payments (invoice_id);
create index on public.fin_payments (date);
create index on public.teams_messages (channel_id, created_at desc);
create index on public.mkt_insights_daily (date);
