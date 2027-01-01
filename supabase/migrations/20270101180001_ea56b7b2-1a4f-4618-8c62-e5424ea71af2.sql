CREATE OR REPLACE FUNCTION public.create_conditional_alert(
  _user_id uuid,
  _name text,
  _natural_language text,
  _conditions jsonb,
  _logic text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_balance integer;
  v_assets text[];
  v_alert public.conditional_alerts%ROWTYPE;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'resolver_only';
  END IF;
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'identity_required';
  END IF;
  IF _name IS NULL OR length(trim(_name)) < 1 OR length(trim(_name)) > 50 THEN
    RAISE EXCEPTION 'invalid_name';
  END IF;
  IF _natural_language IS NULL OR length(trim(_natural_language)) < 5 OR length(_natural_language) > 2000 THEN
    RAISE EXCEPTION 'invalid_prompt';
  END IF;
  IF lower(trim(_logic)) NOT IN ('and', 'or') THEN
    RAISE EXCEPTION 'invalid_logic';
  END IF;
  IF _conditions IS NULL OR jsonb_typeof(_conditions) <> 'array'
     OR jsonb_array_length(_conditions) < 1 OR jsonb_array_length(_conditions) > 10 THEN
    RAISE EXCEPTION 'invalid_conditions';
  END IF;
  IF EXISTS (
    SELECT 1
      FROM jsonb_array_elements(_conditions) AS item(value)
     WHERE coalesce(jsonb_typeof(value->'asset_id'), '') <> 'string'
        OR coalesce(value->>'asset_id', '') !~ '^[a-z0-9][a-z0-9-]{0,63}$'
        OR coalesce(jsonb_typeof(value->'asset_symbol'), '') <> 'string'
        OR length(coalesce(value->>'asset_symbol', '')) < 1
        OR length(coalesce(value->>'asset_symbol', '')) > 16
        OR coalesce(value->>'metric', '') NOT IN ('price','price_change_24h_pct','price_change_7d_pct','volume_24h','volume_ratio_24h','market_cap')
        OR coalesce(value->>'operator', '') NOT IN ('gt','lt','gte','lte')
        OR coalesce(jsonb_typeof(value->'value'), '') <> 'number'
  ) THEN
    RAISE EXCEPTION 'invalid_conditions';
  END IF;

  SELECT array_agg(DISTINCT value->>'asset_id') INTO v_assets
    FROM jsonb_array_elements(_conditions) AS item(value);
  v_balance := public.deduct_credits_atomic(_user_id, NULL, 2, 'AI Conditional Alert');
  IF v_balance < 0 THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;

  INSERT INTO public.conditional_alerts
    (user_id, name, natural_language, conditions, logic, assets_involved, status)
  VALUES
    (_user_id, trim(_name), trim(_natural_language), _conditions, upper(trim(_logic)), v_assets, 'active')
  RETURNING * INTO v_alert;

  RETURN to_jsonb(v_alert);
END;
$function$;

REVOKE ALL ON FUNCTION public.create_conditional_alert(uuid, text, text, jsonb, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_conditional_alert(uuid, text, text, jsonb, text) TO service_role;