CREATE OR REPLACE FUNCTION public.ensure_credits_account(_user_id uuid, _wallet text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_balance integer;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'authentication_required';
    END IF;
    IF _user_id IS DISTINCT FROM auth.uid() OR _wallet IS NOT NULL THEN
      RAISE EXCEPTION 'identity_mismatch';
    END IF;
  END IF;

  IF _user_id IS NULL AND coalesce(trim(_wallet), '') = '' THEN
    RAISE EXCEPTION 'identity_required';
  END IF;

  IF _user_id IS NOT NULL THEN
    SELECT balance INTO v_balance
      FROM public.user_credits WHERE user_id = _user_id LIMIT 1;
  ELSE
    SELECT balance INTO v_balance
      FROM public.user_credits WHERE wallet_address = _wallet AND user_id IS NULL LIMIT 1;
  END IF;

  IF v_balance IS NOT NULL THEN
    RETURN v_balance;
  END IF;

  INSERT INTO public.user_credits (user_id, wallet_address, balance)
  VALUES (_user_id, CASE WHEN _user_id IS NULL THEN _wallet ELSE NULL END, 100);

  INSERT INTO public.credit_transactions (user_id, wallet_address, amount, transaction_type, description)
  VALUES (_user_id, CASE WHEN _user_id IS NULL THEN _wallet ELSE NULL END,
          100, 'signup_bonus', 'Welcome bonus - 100 free credits');

  RETURN 100;
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_daily_bonus(_user_id uuid, _wallet text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_already integer;
  v_balance integer;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'authentication_required';
    END IF;
    IF _user_id IS DISTINCT FROM auth.uid() OR _wallet IS NOT NULL THEN
      RAISE EXCEPTION 'identity_mismatch';
    END IF;
  END IF;
  IF _user_id IS NULL AND coalesce(trim(_wallet), '') = '' THEN
    RAISE EXCEPTION 'identity_required';
  END IF;

  PERFORM public.ensure_credits_account(_user_id, _wallet);

  IF _user_id IS NOT NULL THEN
    PERFORM 1 FROM public.user_credits WHERE user_id = _user_id FOR UPDATE;
  ELSE
    PERFORM 1 FROM public.user_credits
     WHERE wallet_address = _wallet AND user_id IS NULL FOR UPDATE;
  END IF;

  SELECT count(*) INTO v_already
    FROM public.credit_transactions
   WHERE transaction_type = 'daily_login'
     AND created_at >= date_trunc('day', now())
     AND ((_user_id IS NOT NULL AND user_id = _user_id)
       OR (_user_id IS NULL AND wallet_address = _wallet));

  IF v_already > 0 THEN
    IF _user_id IS NOT NULL THEN
      SELECT balance INTO v_balance FROM public.user_credits WHERE user_id = _user_id LIMIT 1;
    ELSE
      SELECT balance INTO v_balance FROM public.user_credits WHERE wallet_address = _wallet AND user_id IS NULL LIMIT 1;
    END IF;
    RETURN -1;
  END IF;

  UPDATE public.user_credits
     SET balance = balance + 10, updated_at = now()
   WHERE (_user_id IS NOT NULL AND user_id = _user_id)
      OR (_user_id IS NULL AND wallet_address = _wallet AND user_id IS NULL)
   RETURNING balance INTO v_balance;

  INSERT INTO public.credit_transactions (user_id, wallet_address, amount, transaction_type, description)
  VALUES (_user_id, CASE WHEN _user_id IS NULL THEN _wallet ELSE NULL END,
          10, 'daily_login', 'Daily login bonus - 10 credits');

  RETURN v_balance;
END;
$function$;

CREATE OR REPLACE FUNCTION public.deduct_credits_atomic(_user_id uuid, _wallet text, _amount integer, _description text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid;
  v_balance integer;
BEGIN
  IF _amount IS NULL OR _amount <= 0 OR _amount > 1000 THEN
    RAISE EXCEPTION 'invalid_amount';
  END IF;
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'authentication_required';
    END IF;
    IF _user_id IS DISTINCT FROM auth.uid() OR _wallet IS NOT NULL THEN
      RAISE EXCEPTION 'identity_mismatch';
    END IF;
  END IF;
  IF _user_id IS NULL AND coalesce(trim(_wallet), '') = '' THEN
    RAISE EXCEPTION 'identity_required';
  END IF;

  IF _user_id IS NOT NULL THEN
    SELECT id, balance INTO v_id, v_balance
      FROM public.user_credits WHERE user_id = _user_id FOR UPDATE LIMIT 1;
  ELSE
    SELECT id, balance INTO v_id, v_balance
      FROM public.user_credits
     WHERE wallet_address = _wallet AND user_id IS NULL FOR UPDATE LIMIT 1;
  END IF;

  IF v_id IS NULL THEN
    PERFORM public.ensure_credits_account(_user_id, _wallet);
    IF _user_id IS NOT NULL THEN
      SELECT id, balance INTO v_id, v_balance
        FROM public.user_credits WHERE user_id = _user_id FOR UPDATE LIMIT 1;
    ELSE
      SELECT id, balance INTO v_id, v_balance
        FROM public.user_credits
       WHERE wallet_address = _wallet AND user_id IS NULL FOR UPDATE LIMIT 1;
    END IF;
  END IF;

  IF v_balance < _amount THEN
    RETURN -1;
  END IF;

  UPDATE public.user_credits SET balance = balance - _amount, updated_at = now() WHERE id = v_id;
  INSERT INTO public.credit_transactions (user_id, wallet_address, amount, transaction_type, description)
  VALUES (_user_id, CASE WHEN _user_id IS NULL THEN _wallet ELSE NULL END,
          -_amount, 'usage', coalesce(_description, 'AI usage'));

  RETURN v_balance - _amount;
END;
$function$;

CREATE OR REPLACE FUNCTION public.add_credits(_user_id uuid, _wallet text, _amount integer, _type text, _description text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_balance integer;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'resolver_only';
  END IF;
  IF _amount IS NULL OR _amount <= 0 OR _amount > 100000 THEN
    RAISE EXCEPTION 'invalid_amount';
  END IF;
  IF _user_id IS NULL AND coalesce(trim(_wallet), '') = '' THEN
    RAISE EXCEPTION 'identity_required';
  END IF;

  PERFORM public.ensure_credits_account(_user_id, _wallet);
  UPDATE public.user_credits
     SET balance = balance + _amount, updated_at = now()
   WHERE (_user_id IS NOT NULL AND user_id = _user_id)
      OR (_user_id IS NULL AND wallet_address = _wallet AND user_id IS NULL)
   RETURNING balance INTO v_balance;

  INSERT INTO public.credit_transactions (user_id, wallet_address, amount, transaction_type, description)
  VALUES (_user_id, CASE WHEN _user_id IS NULL THEN _wallet ELSE NULL END,
          _amount, coalesce(_type, 'adjustment'), _description);
  RETURN v_balance;
END;
$function$;

REVOKE ALL ON FUNCTION public.ensure_credits_account(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_credits_account(uuid, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.claim_daily_bonus(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_daily_bonus(uuid, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.deduct_credits_atomic(uuid, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deduct_credits_atomic(uuid, text, integer, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.add_credits(uuid, text, integer, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_credits(uuid, text, integer, text, text) TO service_role;

DROP POLICY IF EXISTS "Owner can insert" ON public.conditional_alerts;
REVOKE INSERT ON TABLE public.conditional_alerts FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_conditional_alert(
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
  v_user_id uuid := auth.uid();
  v_balance integer;
  v_assets text[];
  v_alert public.conditional_alerts%ROWTYPE;
BEGIN
  IF v_user_id IS NULL OR auth.role() <> 'authenticated' THEN
    RAISE EXCEPTION 'authentication_required';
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
  v_balance := public.deduct_credits_atomic(v_user_id, NULL, 2, 'AI Conditional Alert');
  IF v_balance < 0 THEN
    RAISE EXCEPTION 'insufficient_credits';
  END IF;

  INSERT INTO public.conditional_alerts
    (user_id, name, natural_language, conditions, logic, assets_involved, status)
  VALUES
    (v_user_id, trim(_name), trim(_natural_language), _conditions, upper(trim(_logic)), v_assets, 'active')
  RETURNING * INTO v_alert;

  RETURN to_jsonb(v_alert);
END;
$function$;

REVOKE ALL ON FUNCTION public.create_conditional_alert(text, text, jsonb, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_conditional_alert(text, text, jsonb, text) TO authenticated;

DROP POLICY IF EXISTS "Anyone authenticated can read comments" ON public.community_comments;
CREATE POLICY "Authenticated users can read comments on visible posts"
  ON public.community_comments FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.community_posts AS visible_post
     WHERE visible_post.id = community_comments.post_id
  ));

DROP POLICY IF EXISTS "Authenticated users can view prediction market events" ON public.prediction_market_events;
CREATE POLICY "Authenticated users can view events for visible markets"
  ON public.prediction_market_events FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.prediction_markets AS visible_market
     WHERE visible_market.id = prediction_market_events.market_id
  ));