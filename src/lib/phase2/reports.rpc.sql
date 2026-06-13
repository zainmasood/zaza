-- Report aggregation RPC (apply via Supabase migration or SQL editor)
-- Reduces full-table loads in getOperationsReport for large datasets.

CREATE OR REPLACE FUNCTION public.get_ticket_status_summary()
RETURNS TABLE (
  status text,
  ticket_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT status, COUNT(*)::bigint AS ticket_count
  FROM public.tickets
  GROUP BY status;
$$;

GRANT EXECUTE ON FUNCTION public.get_ticket_status_summary() TO authenticated;
