DROP POLICY "Authenticated can view reviews" ON public.reviews;

CREATE POLICY "Owners vendors and admins can view reviews"
ON public.reviews
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'ADMIN'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.offers AS offer
    JOIN public.vendors AS vendor ON vendor.id = offer.vendor_id
    WHERE offer.id = reviews.offer_id
      AND vendor.user_id = auth.uid()
  )
);