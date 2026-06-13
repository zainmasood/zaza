-- Automated notifications for ticket and assignment lifecycle events

CREATE OR REPLACE FUNCTION public.notify_on_assignment_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  engineer_user_id uuid;
BEGIN
  SELECT p.id INTO engineer_user_id
  FROM public.profiles p
  WHERE p.engineer_id = NEW.engineer_id
  LIMIT 1;

  IF engineer_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (title, body, type, target_user_id, related_type, related_id, created_by)
    VALUES (
      'تكليف ميداني جديد',
      'تم إسناد مهمة ميدانية جديدة إليك.',
      'assignment',
      engineer_user_id,
      'assignment',
      NEW.id,
      NEW.assigned_by
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_assignment_insert ON public.assignments;
CREATE TRIGGER trg_notify_assignment_insert
AFTER INSERT ON public.assignments
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_assignment_insert();

CREATE OR REPLACE FUNCTION public.notify_on_ticket_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.notifications (title, body, type, target_role, related_type, related_id, created_by)
    VALUES (
      'تحديث حالة تذكرة',
      format('تغيرت حالة التذكرة إلى: %s', NEW.status),
      'status_change',
      'support_engineer'::public.app_role,
      'ticket',
      NEW.id,
      NEW.status_updated_by
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_ticket_status_change ON public.tickets;
CREATE TRIGGER trg_notify_ticket_status_change
AFTER UPDATE OF status ON public.tickets
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_ticket_status_change();

-- Report aggregation RPC for dashboard/reports at scale
CREATE OR REPLACE FUNCTION public.get_ticket_status_summary()
RETURNS TABLE (status text, ticket_count bigint)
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
