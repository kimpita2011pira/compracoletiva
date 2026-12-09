import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  resolve(process.cwd(), "drizzle/migrations/0001_restrict_review_visibility.sql"),
  "utf8",
);
const policy = migration.replace(/\s+/g, " ");

describe("review read access", () => {
  it("removes the unrestricted authenticated read rule", () => {
    expect(policy).toContain('DROP POLICY "Authenticated can view reviews" ON public.reviews');
    expect(policy).not.toMatch(/USING\s*\(\s*true\s*\)/i);
  });

  it("allows authors to read their own reviews", () => {
    expect(policy).toContain("user_id = auth.uid()");
  });

  it("allows vendors to read reviews only through their own offers", () => {
    expect(policy).toContain("JOIN public.vendors AS vendor ON vendor.id = offer.vendor_id");
    expect(policy).toContain("WHERE offer.id = reviews.offer_id AND vendor.user_id = auth.uid()");
  });

  it("allows only authenticated administrators to moderate every review", () => {
    expect(policy).toContain("TO authenticated");
    expect(policy).toContain("public.has_role(auth.uid(), 'ADMIN'::public.app_role)");
  });
});
