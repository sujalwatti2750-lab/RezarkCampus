CREATE OR REPLACE FUNCTION public.review_professional_verification(
  p_verification_id uuid,
  p_decision text,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_row record;
  v_is_admin boolean := false;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision: %', p_decision USING ERRCODE = '22023';
  END IF;

  -- Lock the verification row
  SELECT * INTO v_row
  FROM public.professional_verifications
  WHERE id = p_verification_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Professional verification not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_row.status <> 'pending' THEN
    RAISE EXCEPTION 'Verification is already %', v_row.status USING ERRCODE = '22023';
  END IF;

  -- Verify caller is an active admin / operator for the same university
  SELECT EXISTS (
    SELECT 1
    FROM public.university_memberships m
    WHERE m.user_id = v_actor_id
      AND m.university_id = v_row.university_id
      AND m.status = 'active'
      AND m.role IN ('admin', 'university_operator', 'university_admin', 'super_admin')
  ) INTO v_is_admin;

  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Admin privileges required' USING ERRCODE = '42501';
  END IF;

  -- 1. Update verification status
  UPDATE public.professional_verifications
  SET
    status = p_decision,
    reviewed_by = v_actor_id,
    reviewed_at = now(),
    review_notes = COALESCE(p_notes, review_notes)
  WHERE id = p_verification_id;

  -- 2. Activate membership on approval
  IF p_decision = 'approved' THEN
    INSERT INTO public.university_memberships (user_id, university_id, role, status, is_default)
    VALUES (v_row.user_id, v_row.university_id, 'professional', 'active', true)
    ON CONFLICT (user_id, university_id)
    DO UPDATE SET
      role = 'professional',
      status = 'active',
      updated_at = now();
  END IF;

  -- 3. Record audit event
  INSERT INTO public.audit_events (
    university_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    v_row.university_id,
    v_actor_id,
    'professional_verification_' || p_decision,
    'professional_verifications',
    p_verification_id,
    jsonb_build_object(
      'target_user_id', v_row.user_id,
      'decision', p_decision,
      'notes', p_notes
    )
  );

  RETURN jsonb_build_object(
    'verification_id', p_verification_id,
    'user_id', v_row.user_id,
    'status', p_decision
  );
END;
$$;

REVOKE ALL ON FUNCTION public.review_professional_verification(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_professional_verification(uuid, text, text) TO authenticated;