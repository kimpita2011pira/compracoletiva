import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchPublicPlatformSettings, fetchCityCommission } from "@/lib/publicSettings";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

beforeEach(() => rpc.mockReset());

describe("limited public settings access", () => {
  it("returns only published fields, excluding future private fields", async () => {
    rpc.mockResolvedValue({ data: [{ monthly_admin_fee: 5, logo_url: null, private_note: "private" }], error: null });
    const settings = await fetchPublicPlatformSettings();
    expect(rpc).toHaveBeenCalledWith("get_public_platform_settings");
    expect(settings).toEqual({ monthly_admin_fee: 5, logo_url: null });
    expect(settings).not.toHaveProperty("private_note");
  });

  it("propagates access failures instead of hiding a configured fee", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("denied") });
    await expect(fetchPublicPlatformSettings()).rejects.toThrow("denied");
  });

  it("returns a rate without franchise identity", async () => {
    rpc.mockResolvedValue({ data: [{ commission_rate: 12, franchise_id: "private" }], error: null });
    expect(await fetchCityCommission(" Piracicaba ")).toEqual({ commission_rate: 12 });
    expect(rpc).toHaveBeenCalledWith("get_city_commission", { p_city: "Piracicaba" });
  });
});