-- Allow a signed-in merchant to create their own subscription request
-- (admin policy previously allowed only platform admins, blocking billing UI).
drop policy if exists merchant_request_insert on public.subscription_requests;
create policy merchant_request_insert on public.subscription_requests
 for insert to authenticated
 with check (merchant_id is null or exists (
   select 1 from public.merchant_staff s
   where s.merchant_id = subscription_requests.merchant_id
     and s.user_id = auth.uid() and s.active));
drop policy if exists merchant_request_read on public.subscription_requests;
create policy merchant_request_read on public.subscription_requests
 for select to authenticated
 using (exists (
   select 1 from public.merchant_staff s
   where s.merchant_id = subscription_requests.merchant_id
     and s.user_id = auth.uid() and s.active));
