CREATE OR REPLACE FUNCTION public.portal_fetch(p_code text, p_password text, p_name text, p_start date, p_end date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_access public.external_accesses%ROWTYPE;
  v_chk jsonb;
  v_orders jsonb;
  v_branding jsonb;
  v_mostra_recoleta boolean;
  v_name text;
BEGIN
  v_chk := public.portal__verificar(p_code, p_password, 'login');
  IF NOT COALESCE((v_chk->>'ok')::boolean, false) THEN RETURN v_chk; END IF;
  SELECT * INTO v_access FROM public.external_accesses WHERE id = (v_chk->>'id')::uuid;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','invalid_password'); END IF;
  v_name := translate(lower(trim(coalesce(p_name,''))), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn');
  IF v_access.type <> 'paciente' AND v_name = '' THEN
    IF p_start IS NULL OR p_end IS NULL OR p_end < p_start OR p_end - p_start > 29 THEN
      RETURN jsonb_build_object('ok',false,'error','invalid_period');
    END IF;
  END IF;
  v_mostra_recoleta := v_access.type IN ('parceiro','local','medico');
  SELECT jsonb_build_object('brand_name', b.brand_name, 'logo_url', b.logo_url) INTO v_branding
  FROM public.company_branding b WHERE b.company_id = v_access.company_id;
  SELECT COALESCE(jsonb_agg(o ORDER BY o->>'created_at' DESC, o->>'id' DESC), '[]'::jsonb) INTO v_orders
  FROM (
    SELECT jsonb_build_object(
      'id', ao.id,
      'protocol', ao.protocol,
      'order_number', ao.order_number,
      'patient_name', ao.patient_name,
      'status', ao.status,
      'created_at', ao.created_at,
      'delivery_date', ao.delivery_date,
      'origin_name', ao.origin_name,
      'doctor_name', ao.doctor_name,
      'convenio_name', ao.convenio_name,
      'exams', (
        SELECT COALESCE(jsonb_agg(x ORDER BY x->>'name'), '[]'::jsonb) FROM (
          SELECT jsonb_build_object(
            'id', r.id,
            'name', r.exam_name,
            'code', r.exam_code,
            'status', CASE
              WHEN r.status = 'released' THEN 'released'
              WHEN gx.e->>'status' = 'cancelled' THEN 'cancelled'
              WHEN jsonb_typeof(gx.e->'recollection') = 'object'
                AND (r.typed_at IS NULL
                     OR r.typed_at <= COALESCE(CASE WHEN COALESCE(gx.e->'recollection'->>'requestedAt','') ~ '^\d{4}-\d{2}-\d{2}'
                                                    THEN (gx.e->'recollection'->>'requestedAt')::timestamptz END,
                                               'infinity'::timestamptz))
                THEN 'open'
              ELSE r.status END,
            'released_at', r.released_at,
            'blocked', (v_access.type = ANY(COALESCE(r.portal_blocked_types, ARRAY[]::text[]))),
            'recollection', CASE
              WHEN v_mostra_recoleta AND jsonb_typeof(gx.e->'recollection') = 'object'
                THEN jsonb_build_object('requestedAt', COALESCE(gx.e->'recollection'->>'requestedAt',''))
              ELSE NULL END
          ) AS x
          FROM public.lab_exam_results r
          LEFT JOIN LATERAL (
            SELECT ex AS e
            FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ao.lab_guides) = 'array' THEN ao.lab_guides ELSE '[]'::jsonb END) g,
                 jsonb_array_elements(CASE WHEN jsonb_typeof(g->'exams') = 'array' THEN g->'exams' ELSE '[]'::jsonb END) ex
            WHERE COALESCE(ex->>'examId', ex->>'id') IS NOT NULL
              AND (r.exam_ref = ao.id::text || ':' || COALESCE(ex->>'examId', ex->>'id')
                   OR r.exam_ref = COALESCE(ex->>'examId', ex->>'id')
                   OR lower(r.exam_name) = lower(ex->>'name'))
            LIMIT 1
          ) gx ON true
          WHERE r.order_id = ao.id
          UNION ALL
          SELECT jsonb_build_object(
            'id', ao.id::text || ':' || ge.k,
            'name', ge.e->>'name',
            'code', COALESCE(ge.e->>'internalCode', ge.e->>'code'),
            'status', CASE WHEN ge.e->>'status' = 'cancelled' THEN 'cancelled'
                           WHEN jsonb_typeof(ge.e->'recollection') = 'object' THEN 'open'
                           ELSE 'pending' END,
            'released_at', NULL,
            'blocked', false,
            'recollection', CASE
              WHEN v_mostra_recoleta AND jsonb_typeof(ge.e->'recollection') = 'object'
                THEN jsonb_build_object('requestedAt', COALESCE(ge.e->'recollection'->>'requestedAt',''))
              ELSE NULL END
          )
          FROM (
            SELECT ex AS e, COALESCE(ex->>'examId', ex->>'id') AS k
            FROM jsonb_array_elements(CASE WHEN jsonb_typeof(ao.lab_guides) = 'array' THEN ao.lab_guides ELSE '[]'::jsonb END) g,
                 jsonb_array_elements(CASE WHEN jsonb_typeof(g->'exams') = 'array' THEN g->'exams' ELSE '[]'::jsonb END) ex
          ) ge
          WHERE ge.k IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.lab_exam_results r2
              WHERE r2.order_id = ao.id
                AND (r2.exam_ref = ao.id::text || ':' || ge.k
                     OR r2.exam_ref = ge.k
                     OR lower(r2.exam_name) = lower(ge.e->>'name'))
            )
        ) s2
      )
    ) AS o
    FROM public.attendance_orders ao
    WHERE ao.company_id = v_access.company_id
      AND ao.status <> 'deleted'
      AND (
        (v_access.type = 'paciente' AND ao.patient_id = v_access.patient_id)
        OR (v_access.type = 'medico' AND ao.doctor_id = v_access.doctor_id)
        OR (v_access.type = 'local' AND ao.origin_id = v_access.origin_id)
        OR (v_access.type = 'parceiro' AND ao.origin_id = ANY(COALESCE(v_access.partner_origin_ids, ARRAY[]::uuid[])))
      )
      AND (
        v_access.type = 'paciente'
        OR (v_name <> '' AND strpos(translate(lower(coalesce(ao.patient_name,'')), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), v_name) > 0)
        OR (v_name = '' AND ao.created_at >= (p_start::timestamp AT TIME ZONE 'America/Sao_Paulo')
            AND ao.created_at < ((p_end + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo'))
      )
    ORDER BY ao.created_at DESC, ao.id DESC
  ) s;
  RETURN jsonb_build_object(
    'ok', true,
    'access', jsonb_build_object('name', v_access.name, 'type', v_access.type, 'access_code', v_access.access_code),
    'company', (SELECT jsonb_build_object('name', c.name) FROM public.companies c WHERE c.id = v_access.company_id),
    'branding', v_branding,
    'orders', v_orders
  );
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.portal_fetch(text,text,text,date,date) FROM PUBLIC, anon;
-- Portal visitors have no ERP login: the existing code/password verifier authorizes
-- only the same company and linked patient/doctor/origins, never arbitrary records.
GRANT EXECUTE ON FUNCTION public.portal_fetch(text,text,text,date,date) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.portal_fetch(text,text,text,date,date) IS 'Portal filtered search: code/password scoped, name overrides dates, period max 30 inclusive days. No historical 100-order cap.';