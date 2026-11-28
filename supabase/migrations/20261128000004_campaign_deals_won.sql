-- Marketing cannot read crm_*, so the sync stores an aggregate win count per campaign (no deal detail).
alter table public.mkt_campaigns add column deals_won int not null default 0;
