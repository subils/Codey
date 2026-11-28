-- Codey · hardening (defense in depth)
-- RLS without policies already blocks the anon/authenticated keys; this also
-- removes Supabase's default grants to those roles, so even a mistaken policy
-- added later could not expose data. The app only uses service_role.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
