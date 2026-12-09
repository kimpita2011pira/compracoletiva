CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = _user_id AND r.role = _role)
 AND (_user_id = auth.uid() OR auth.role() = 'service_role'
 OR (auth.uid() IS NULL AND current_setting('role', true) NOT IN ('anon','authenticated'))
 OR EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = auth.uid() AND a.role = 'ADMIN'));
$$;
CREATE OR REPLACE FUNCTION public.is_franchisee_for_city(_user_id uuid, _city varchar, _state varchar)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT (_user_id = auth.uid() OR public.has_role(auth.uid(),'ADMIN') OR auth.role() = 'service_role')
 AND EXISTS (SELECT 1 FROM public.franchises f JOIN public.franchise_cities fc ON fc.franchise_id=f.id
 WHERE f.user_id=_user_id AND f.active AND fc.city=_city AND fc.state=_state);
$$;
CREATE OR REPLACE FUNCTION public.get_franchisee_cities(_user_id uuid)
RETURNS TABLE(city varchar, state varchar) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT fc.city,fc.state FROM public.franchises f JOIN public.franchise_cities fc ON fc.franchise_id=f.id
 WHERE f.user_id=_user_id AND f.active
 AND (_user_id=auth.uid() OR public.has_role(auth.uid(),'ADMIN') OR auth.role()='service_role');
$$;
CREATE OR REPLACE FUNCTION public.get_city_commission(p_city text)
RETURNS TABLE(commission_rate numeric) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT f.commission_rate FROM public.franchise_cities fc JOIN public.franchises f ON f.id=fc.franchise_id
 WHERE auth.uid() IS NOT NULL AND fc.city=trim(p_city) AND f.active
 AND length(trim(p_city)) BETWEEN 1 AND 200
 AND (public.has_role(auth.uid(),'ADMIN') OR f.user_id=auth.uid()
 OR EXISTS (SELECT 1 FROM public.vendors v WHERE v.user_id=auth.uid() AND v.city=fc.city))
 ORDER BY fc.id LIMIT 1;
$$;
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.user_roles(user_id,role)
 VALUES (NEW.id, CASE WHEN NEW.raw_user_meta_data->>'role'='VENDEDOR'
 THEN 'VENDEDOR'::public.app_role ELSE 'CLIENTE'::public.app_role END)
 ON CONFLICT(user_id,role) DO NOTHING;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role), public.is_franchisee_for_city(uuid,varchar,varchar), public.get_franchisee_cities(uuid), public.get_city_commission(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role), public.is_franchisee_for_city(uuid,varchar,varchar), public.get_franchisee_cities(uuid), public.get_city_commission(text) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.protect_profile_fee_exemption()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role()='service_role' OR (auth.uid() IS NULL AND current_setting('role',true) NOT IN ('anon','authenticated'))
 OR public.has_role(auth.uid(),'ADMIN') THEN RETURN NEW; END IF;
 IF (TG_OP='INSERT' AND NEW.admin_fee_exempt) THEN RAISE EXCEPTION 'Somente o administrador pode conceder isenção'; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.admin_fee_exempt IS DISTINCT FROM OLD.admin_fee_exempt THEN RAISE EXCEPTION 'Somente o administrador pode conceder isenção'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_profile_fee_exemption BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fee_exemption();
CREATE OR REPLACE FUNCTION public.protect_vendor_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role()='service_role' OR (auth.uid() IS NULL AND current_setting('role',true) NOT IN ('anon','authenticated'))
 OR public.has_role(auth.uid(),'ADMIN') THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' AND NEW.status <> 'PENDENTE' THEN RAISE EXCEPTION 'O cadastro deve aguardar aprovação'; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'PENDENTE' THEN RAISE EXCEPTION 'Somente o administrador pode aprovar o cadastro'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_vendor_approval BEFORE INSERT OR UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.protect_vendor_approval();
CREATE OR REPLACE FUNCTION public.protect_withdrawal_submission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role()='service_role' OR (auth.uid() IS NULL AND current_setting('role',true) NOT IN ('anon','authenticated'))
 OR public.has_role(auth.uid(),'ADMIN') THEN RETURN NEW; END IF;
 IF NEW.status IS DISTINCT FROM 'PENDENTE' OR NEW.processed_at IS NOT NULL OR NEW.admin_note IS NOT NULL THEN
 RAISE EXCEPTION 'O saque deve aguardar análise'; END IF;
 IF NEW.vendor_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.vendors v WHERE v.id=NEW.vendor_id AND v.user_id=auth.uid()) THEN
 RAISE EXCEPTION 'Vendedor inválido para este saque'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_withdrawal_submission BEFORE INSERT ON public.withdrawal_requests FOR EACH ROW EXECUTE FUNCTION public.protect_withdrawal_submission();
REVOKE EXECUTE ON FUNCTION public.protect_profile_fee_exemption(),public.protect_vendor_approval(),public.protect_withdrawal_submission() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.protect_profile_fee_exemption(),public.protect_vendor_approval(),public.protect_withdrawal_submission() TO service_role;
DROP POLICY "Users manage own orders" ON public.orders;
CREATE POLICY "Users read own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid()=user_id);
ALTER POLICY "Franchisees view own franchise" ON public.franchises TO authenticated USING (auth.uid()=user_id AND active);
ALTER POLICY "Franchisees view own cities" ON public.franchise_cities TO authenticated USING (EXISTS(SELECT 1 FROM public.franchises f WHERE f.id=franchise_id AND f.user_id=auth.uid() AND f.active));

DO $$ DECLARE d text; fn text; BEGIN
 FOREACH fn IN ARRAY ARRAY['run_monthly_admin_fee()','notify_users_missing_address()','fix_vendor_offer_credits(uuid)'] LOOP
  d := pg_get_functiondef(('public.'||fn)::regprocedure);
  d := regexp_replace(d,'BEGIN', 'BEGIN
 IF NOT (COALESCE(auth.role()=''service_role'',false)
 OR (auth.uid() IS NULL AND current_setting(''role'',true) NOT IN (''anon'',''authenticated''))
 OR COALESCE(public.has_role(auth.uid(),''ADMIN''),false)) THEN
 RAISE EXCEPTION ''Acesso negado'' USING ERRCODE=''42501''; END IF;');
  IF fn='fix_vendor_offer_credits(uuid)' THEN
   d := replace(d,'SELECT * INTO v_offer FROM offers WHERE id = p_offer_id;', 'SELECT * INTO v_offer FROM offers WHERE id = p_offer_id FOR UPDATE;');
   d := replace(d,'-- Busca a carteira do vendedor', 'IF v_offer.end_date > now() OR v_offer.sold_quantity < v_offer.min_quantity OR v_offer.status IN (''PAUSADA'',''CANCELADA'',''EXPIRADA'') THEN
 RAISE EXCEPTION ''Oferta ainda não elegível para crédito''; END IF;
 -- Busca a carteira do vendedor');
  END IF;
  EXECUTE d;
 END LOOP;
 d := pg_get_functiondef('public.charge_admin_fee_current_month(uuid)'::regprocedure);
 d := regexp_replace(d,'BEGIN','BEGIN
 IF NOT (COALESCE(_user_id=auth.uid(),false) OR COALESCE(auth.role()=''service_role'',false)
 OR (auth.uid() IS NULL AND current_setting(''role'',true) NOT IN (''anon'',''authenticated''))
 OR COALESCE(public.has_role(auth.uid(),''ADMIN''),false)) THEN RAISE EXCEPTION ''Acesso negado'' USING ERRCODE=''42501''; END IF;');
 EXECUTE d;
 d := pg_get_functiondef('public.reserve_offer(uuid,integer,public.delivery_type,uuid)'::regprocedure);
 d := replace(d,'IF p_quantity IS NULL OR p_quantity < 1 THEN', 'IF p_delivery_type IS NULL THEN RAISE EXCEPTION ''Tipo de entrega inválido''; END IF;
 IF p_address_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.addresses a WHERE a.id=p_address_id AND a.user_id=v_user_id) THEN
 RAISE EXCEPTION ''Endereço não pertence à sua conta'' USING ERRCODE=''42501''; END IF;
 IF p_delivery_type=''DELIVERY'' AND p_address_id IS NULL THEN RAISE EXCEPTION ''Selecione um endereço de entrega''; END IF;
 IF p_quantity IS NULL OR p_quantity < 1 THEN');
 EXECUTE d;
 d := pg_get_functiondef('public.notify_interested_users(uuid,uuid)'::regprocedure);
 d := replace(d,'FOR v_interest IN', 'IF NOT EXISTS(SELECT 1 FROM public.offers o JOIN public.vendors v ON v.id=o.vendor_id WHERE o.id=p_source_offer_id AND v.user_id=auth.uid()) THEN
 RAISE EXCEPTION ''Acesso negado à oferta de origem'' USING ERRCODE=''42501''; END IF;
 FOR v_interest IN');
 EXECUTE d;
END $$;
REVOKE EXECUTE ON FUNCTION public.charge_admin_fee_current_month(uuid),public.run_monthly_admin_fee(),public.notify_users_missing_address(),public.fix_vendor_offer_credits(uuid),public.reserve_offer(uuid,integer,public.delivery_type,uuid),public.notify_interested_users(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.charge_admin_fee_current_month(uuid),public.run_monthly_admin_fee(),public.notify_users_missing_address(),public.fix_vendor_offer_credits(uuid),public.reserve_offer(uuid,integer,public.delivery_type,uuid),public.notify_interested_users(uuid,uuid) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.process_franchisee_commission(p_offer_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_offer public.offers%ROWTYPE; v_franchise record; v_wallet uuid; v_revenue numeric; v_amount numeric;
BEGIN
 IF NOT (COALESCE(auth.role()='service_role',false)
 OR (auth.uid() IS NULL AND current_setting('role',true) NOT IN ('anon','authenticated'))
 OR COALESCE(public.has_role(auth.uid(),'ADMIN'),false)) THEN RAISE EXCEPTION 'Acesso negado' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_offer FROM public.offers WHERE id=p_offer_id FOR UPDATE;
 IF NOT FOUND OR v_offer.status <> 'VALIDADA' THEN RAISE EXCEPTION 'Oferta não validada'; END IF;
 SELECT f.* INTO v_franchise FROM public.franchises f JOIN public.franchise_cities fc ON fc.franchise_id=f.id
 WHERE fc.city=v_offer.city AND f.active ORDER BY fc.id LIMIT 1;
 IF NOT FOUND THEN RETURN; END IF;
 SELECT id INTO v_wallet FROM public.wallets WHERE user_id=v_franchise.user_id FOR UPDATE;
 IF v_wallet IS NULL THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM public.wallet_transactions WHERE wallet_id=v_wallet AND reference_id=p_offer_id AND type IN ('CREDITO','COMISSAO')) THEN RETURN; END IF;
 SELECT COALESCE(SUM(total_price),0) INTO v_revenue FROM public.orders WHERE offer_id=p_offer_id AND status='CONFIRMADO';
 v_amount := ROUND(v_revenue * (v_franchise.commission_rate/100.0),2) - ROUND(v_revenue*0.01,2);
 IF v_amount <= 0 THEN RETURN; END IF;
 UPDATE public.wallets SET balance=balance+v_amount,updated_at=now() WHERE id=v_wallet;
 INSERT INTO public.wallet_transactions(wallet_id,type,amount,description,reference_id)
 VALUES(v_wallet,'COMISSAO',v_amount,'Crédito Comissão Oferta "'||v_offer.title||'" - '||COALESCE(v_offer.city,'')||'/'||COALESCE((SELECT state FROM public.franchise_cities WHERE franchise_id=v_franchise.id AND city=v_offer.city LIMIT 1),''),p_offer_id);
END $$;
REVOKE EXECUTE ON FUNCTION public.process_franchisee_commission(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.process_franchisee_commission(uuid) TO authenticated,service_role;