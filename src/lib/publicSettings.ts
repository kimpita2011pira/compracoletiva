import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const settingsSchema = z.object({
  monthly_admin_fee: z.number(),
  how_to_use_video_url: z.string().nullable().optional(),
  how_to_use_manual_url: z.string().nullable().optional(),
  logo_url: z.string().nullable().optional(),
});

// Public RPCs return deliberately narrow projections, validated at the boundary.
const rpcClient: SupabaseClient = supabase;

export async function fetchPublicPlatformSettings() {
  const { data, error } = await rpcClient.rpc("get_public_platform_settings");
  if (error) throw error;
  const row = z.array(settingsSchema).parse(data)[0];
  return row ?? { monthly_admin_fee: 0 };
}

export async function fetchCityCommission(city: string) {
  if (!city.trim()) return null;
  const { data, error } = await rpcClient.rpc("get_city_commission", { p_city: city.trim() });
  if (error) throw error;
  const rows = z.array(z.object({ commission_rate: z.number() })).parse(data);
  return rows[0] ?? null;
}