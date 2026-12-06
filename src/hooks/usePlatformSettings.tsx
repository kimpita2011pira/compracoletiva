import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicPlatformSettings } from "@/lib/publicSettings";

export interface PlatformSettings {
  monthly_admin_fee: number;
  how_to_use_video_url?: string | null;
  how_to_use_manual_url?: string | null;
  logo_url?: string | null;
}

export function usePlatformSettings() {
  return useQuery({
    queryKey: ["platform-settings"],
    queryFn: fetchPublicPlatformSettings,
  });
}

export function useUpdatePlatformSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: Partial<PlatformSettings>) => {
      const { error } = await supabase
        .from("platform_settings")
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq("id", true);
      
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["platform-settings"] }),
  });
}

export function useUpdateMonthlyAdminFee() {
  const update = useUpdatePlatformSettings();
  return {
    ...update,
    mutate: (fee: number, options?: any) => update.mutate({ monthly_admin_fee: fee }, options)
  };
}
