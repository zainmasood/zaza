-- Production audit fixes: ticket status normalization, error intelligence, user_roles policy

-- 1) Normalize legacy ticket status `new` → `open`
UPDATE public.tickets SET status = 'open' WHERE status = 'new';

ALTER TABLE public.tickets DROP CONSTRAINT IF EXISTS tickets_status_check;
ALTER TABLE public.tickets ADD CONSTRAINT tickets_status_check
  CHECK (status IN ('open','in_progress','resolved_remote','assigned_field','resolved_field','closed'));

-- 2) Fix aging-ticket alert rule: canonical status is `open` not `new`
CREATE OR REPLACE FUNCTION public.evaluate_error_intelligence_alerts(p_event_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ev public.error_intelligence_events%ROWTYPE;
  created_count integer := 0;
  repeated_count integer := 0;
  model_code_count integer := 0;
  current_window integer := 0;
  previous_window integer := 0;
  knowledge_failures integer := 0;
  upload_spikes integer := 0;
  ticket_symptom_count integer := 0;
  ticket_created_at timestamptz;
  ticket_status text;
  product_model text;
BEGIN
  SELECT * INTO ev
  FROM public.error_intelligence_events
  WHERE id = p_event_id;

  IF ev.id IS NULL THEN
    RETURN 0;
  END IF;

  IF ev.customer_system_id IS NOT NULL THEN
    SELECT COUNT(*) INTO repeated_count
    FROM public.error_intelligence_events e
    WHERE e.customer_system_id = ev.customer_system_id
      AND e.normalized_error_signature = ev.normalized_error_signature
      AND e.occurred_at >= now() - interval '7 days';

    IF repeated_count >= 3 THEN
      PERFORM public.upsert_error_intelligence_alert(
        'repeated_same_issue_customer_system',
        'high',
        'تكرار نفس المشكلة في نفس نظام العميل',
        format('تم رصد %s حالات متشابهة خلال 7 أيام.', repeated_count),
        md5('repeated_same_issue_customer_system|' || ev.customer_system_id::text || '|' || ev.normalized_error_signature),
        jsonb_build_object('repeat_count', repeated_count, 'window_days', 7),
        ev.id, ev.ticket_id, ev.assignment_id, ev.knowledge_base_id,
        ev.customer_id, ev.customer_system_id, ev.product_id, ev.error_code_text, ev.created_by
      );
      created_count := created_count + 1;
    END IF;
  END IF;

  IF ev.product_id IS NOT NULL AND COALESCE(trim(ev.error_code_text), '') <> '' THEN
    SELECT p.model INTO product_model FROM public.products p WHERE p.id = ev.product_id;

    SELECT COUNT(*) INTO model_code_count
    FROM public.error_intelligence_events e
    WHERE e.product_id = ev.product_id
      AND lower(trim(COALESCE(e.error_code_text, ''))) = lower(trim(ev.error_code_text))
      AND e.occurred_at >= now() - interval '14 days';

    IF model_code_count >= 3 THEN
      PERFORM public.upsert_error_intelligence_alert(
        'repeated_error_code_same_model',
        'high',
        'تكرار نفس كود العطل لنفس الموديل',
        format('الموديل %s لديه %s حالات لنفس الكود خلال 14 يومًا.', COALESCE(product_model, 'غير معروف'), model_code_count),
        md5('repeated_error_code_same_model|' || ev.product_id::text || '|' || lower(trim(ev.error_code_text))),
        jsonb_build_object('count', model_code_count, 'window_days', 14, 'product_model', product_model),
        ev.id, ev.ticket_id, ev.assignment_id, ev.knowledge_base_id,
        ev.customer_id, ev.customer_system_id, ev.product_id, ev.error_code_text, ev.created_by
      );
      created_count := created_count + 1;
    END IF;
  END IF;

  SELECT COUNT(*) INTO current_window
  FROM public.error_intelligence_events e
  WHERE e.classification = ev.classification
    AND e.occurred_at >= now() - interval '3 days';

  SELECT COUNT(*) INTO previous_window
  FROM public.error_intelligence_events e
  WHERE e.classification = ev.classification
    AND e.occurred_at >= now() - interval '6 days'
    AND e.occurred_at < now() - interval '3 days';

  IF current_window >= 5 AND current_window >= GREATEST(previous_window * 2, 5) THEN
    PERFORM public.upsert_error_intelligence_alert(
      'growing_failure_frequency',
      'medium',
      'تصاعد في وتيرة نوع فشل',
      format('نوع الفشل %s ارتفع إلى %s خلال آخر 3 أيام.', ev.classification::text, current_window),
      md5('growing_failure_frequency|' || ev.classification::text),
      jsonb_build_object('classification', ev.classification::text, 'current_window_count', current_window, 'previous_window_count', previous_window),
      ev.id, ev.ticket_id, ev.assignment_id, ev.knowledge_base_id,
      ev.customer_id, ev.customer_system_id, ev.product_id, ev.error_code_text, ev.created_by
    );
    created_count := created_count + 1;
  END IF;

  IF ev.knowledge_base_id IS NOT NULL THEN
    SELECT COUNT(*) INTO knowledge_failures
    FROM public.knowledge_feedback kf
    WHERE kf.knowledge_base_id = ev.knowledge_base_id
      AND kf.rating = 'failure'
      AND kf.created_at >= now() - interval '30 days';

    IF knowledge_failures >= 4 THEN
      PERFORM public.upsert_error_intelligence_alert(
        'knowledge_failure_spike',
        'high',
        'انخفاض فاعلية مادة معرفية',
        format('تم تسجيل %s تقييمات فشل للمادة خلال 30 يومًا.', knowledge_failures),
        md5('knowledge_failure_spike|' || ev.knowledge_base_id::text),
        jsonb_build_object('failure_feedback_count', knowledge_failures, 'window_days', 30),
        ev.id, ev.ticket_id, ev.assignment_id, ev.knowledge_base_id,
        ev.customer_id, ev.customer_system_id, ev.product_id, ev.error_code_text, ev.created_by
      );
      created_count := created_count + 1;
    END IF;
  END IF;

  IF ev.classification = 'upload_error' THEN
    SELECT COUNT(*) INTO upload_spikes
    FROM public.error_intelligence_events e
    WHERE e.classification = 'upload_error'
      AND e.occurred_at >= now() - interval '24 hours';

    IF upload_spikes >= 5 THEN
      PERFORM public.upsert_error_intelligence_alert(
        'attachment_upload_spike',
        'high',
        'ارتفاع في فشل رفع المرفقات',
        format('تم رصد %s حالات فشل رفع خلال 24 ساعة.', upload_spikes),
        md5('attachment_upload_spike|global'),
        jsonb_build_object('upload_failures_24h', upload_spikes),
        ev.id, ev.ticket_id, ev.assignment_id, ev.knowledge_base_id,
        ev.customer_id, ev.customer_system_id, ev.product_id, ev.error_code_text, ev.created_by
      );
      created_count := created_count + 1;
    END IF;
  END IF;

  IF ev.ticket_id IS NOT NULL THEN
    SELECT t.created_at, t.status INTO ticket_created_at, ticket_status
    FROM public.tickets t
    WHERE t.id = ev.ticket_id;

    SELECT COUNT(*) INTO ticket_symptom_count
    FROM public.error_intelligence_events e
    WHERE e.ticket_id = ev.ticket_id
      AND e.normalized_error_signature = ev.normalized_error_signature
      AND e.occurred_at >= now() - interval '7 days';

    IF ticket_created_at <= now() - interval '72 hours'
      AND ticket_status IN ('open', 'in_progress', 'assigned_field')
      AND ticket_symptom_count >= 3 THEN
      PERFORM public.upsert_error_intelligence_alert(
        'unresolved_ticket_aging_symptoms',
        'critical',
        'تذكرة متقادمة مع أعراض متكررة',
        format('التذكرة ما زالت غير محلولة مع %s أعراض متشابهة متكررة.', ticket_symptom_count),
        md5('unresolved_ticket_aging_symptoms|' || ev.ticket_id::text || '|' || ev.normalized_error_signature),
        jsonb_build_object('ticket_symptom_count', ticket_symptom_count, 'ticket_created_at', ticket_created_at),
        ev.id, ev.ticket_id, ev.assignment_id, ev.knowledge_base_id,
        ev.customer_id, ev.customer_system_id, ev.product_id, ev.error_code_text, ev.created_by
      );
      created_count := created_count + 1;
    END IF;
  END IF;

  RETURN created_count;
END;
$$;

-- 3) Restrict user_roles management to support_engineer only
DROP POLICY IF EXISTS user_roles_support_manage ON public.user_roles;
CREATE POLICY user_roles_support_manage
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'support_engineer'))
WITH CHECK (public.has_role(auth.uid(), 'support_engineer'));
