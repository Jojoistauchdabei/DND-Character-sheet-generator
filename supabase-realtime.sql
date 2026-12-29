-- ============================================================
-- Live-Sync (Realtime) aktivieren: Tabellen in die
-- supabase_realtime-Publication aufnehmen (idempotent)
-- ============================================================

do $$
begin
  alter publication supabase_realtime add table public.sheets;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.dm_state;
exception
  when duplicate_object then null;
end $$;

-- Realtime filtert DELETE-Ereignisse nur mit voller Replica Identity nach user_id.
alter table public.sheets replica identity full;
alter table public.dm_state replica identity full;
