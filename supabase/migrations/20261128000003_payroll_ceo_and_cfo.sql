-- Contract change: payroll readable by the CEO and the CFO (finance AND is_cfo). Nobody else.
drop policy payroll_cfo_only on public.fin_employees;
create policy payroll_ceo_or_cfo on public.fin_employees for select to authenticated
  using ((select app_private.user_role()) = 'ceo' or (select app_private.is_cfo()));
