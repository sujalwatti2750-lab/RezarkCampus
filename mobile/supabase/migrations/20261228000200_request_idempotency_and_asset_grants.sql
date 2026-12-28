-- Migration 5: Allow authenticated students to supply client_request_id (offline idempotency)
-- and optional asset_id (QR asset prefill) when inserting service_requests.

grant insert (client_request_id, asset_id)
  on public.service_requests
  to authenticated;