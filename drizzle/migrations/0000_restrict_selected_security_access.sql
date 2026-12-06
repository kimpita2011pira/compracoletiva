DROP POLICY IF EXISTS "Anyone can read settings" ON public.platform_settings;
CREATE POLICY "Admins read platform settings" ON public.platform_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'ADMIN'::public.app_role));
REVOKE SELECT ON public.platform_settings FROM anon;

CREATE OR REPLACE FUNCTION public.get_public_platform_settings()
RETURNS TABLE(monthly_admin_fee numeric, how_to_use_video_url text, how_to_use_manual_url text, logo_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT s.monthly_admin_fee, s.how_to_use_video_url, s.how_to_use_manual_url, s.logo_url
  FROM public.platform_settings s WHERE s.id IS TRUE;
$$;
REVOKE ALL ON FUNCTION public.get_public_platform_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_platform_settings() TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Authenticated can view votes" ON public.offer_suggestion_votes;
CREATE POLICY "Users read own suggestion votes" ON public.offer_suggestion_votes FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Anyone authenticated can view suggestions" ON public.offer_suggestions;
CREATE POLICY "Users read own or local suggestions" ON public.offer_suggestions FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR city = (SELECT p.city FROM public.profiles p WHERE p.id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Authenticated view franchise cities" ON public.franchise_cities;

CREATE OR REPLACE FUNCTION public.get_city_commission(p_city text)
RETURNS TABLE(commission_rate numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT f.commission_rate FROM public.franchise_cities fc
  JOIN public.franchises f ON f.id = fc.franchise_id
  WHERE auth.uid() IS NOT NULL AND fc.city = trim(p_city) AND f.active = true
    AND length(trim(p_city)) BETWEEN 1 AND 200
  ORDER BY fc.id LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_city_commission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_city_commission(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Public read platform settings" ON storage.objects;
CREATE POLICY "Owners read platform settings files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'platform-settings' AND owner_id = (SELECT auth.uid()::text));