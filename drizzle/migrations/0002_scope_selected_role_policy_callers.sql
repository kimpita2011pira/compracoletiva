ALTER POLICY "Admins manage city licenses" ON public.city_licenses TO authenticated;
ALTER POLICY "Admins manage all offer images" ON public.offer_images TO authenticated;
ALTER POLICY "Admins manage orders" ON public.orders TO authenticated;
ALTER POLICY "Admins view platform wallet" ON public.platform_wallet TO authenticated;
ALTER POLICY "Admins can view all profiles" ON public.profiles TO authenticated;
ALTER POLICY "Admins can manage roles" ON public.user_roles TO authenticated;