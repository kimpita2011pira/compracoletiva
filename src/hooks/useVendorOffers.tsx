import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useVendor } from "@/hooks/useVendor";
import type { Tables, Database } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";

type OfferStatus = Database["public"]["Enums"]["offer_status"];

export type VendorOffer = Tables<"offers"> & {
  orders_count?: number;
  deleted_at?: string | null;
};

export function useVendorOffers() {
  const { vendor } = useVendor();

  const offersQuery = useQuery({
    queryKey: ["vendor-offers", vendor?.id],
    queryFn: async () => {
      if (!vendor) return [];
      const { data, error } = await supabase
        .from("offers")
        .select("*")
        .eq("vendor_id", vendor.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return ((data ?? []) as VendorOffer[]).filter((o) => !o.deleted_at);
    },
    enabled: !!vendor,
    staleTime: 1000 * 60,
  });

  return {
    offers: offersQuery.data ?? [],
    isLoading: offersQuery.isLoading,
  };
}

export function useCancelOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase
        .from("offers")
        .update({ status: "CANCELADA" as OfferStatus })
        .eq("id", offerId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-offers"] });
      queryClient.invalidateQueries({ queryKey: ["offers-active"] });
    },
  });
}

export function useDeleteOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase.rpc("delete_vendor_offer", {
        p_offer_id: offerId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-offers"] });
      queryClient.invalidateQueries({ queryKey: ["offers-active"] });
      queryClient.invalidateQueries({ queryKey: ["offers-closed"] });
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast({
        title: "Oferta excluída",
        description: "Ela saiu da vitrine e da sua lista. O registro ficou guardado com o administrador.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao excluir oferta",
        description: error.message || "Tente novamente mais tarde",
        variant: "destructive",
      });
    },
  });
}

export function useReactivateOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ offerId, newEndDate }: { offerId: string; newEndDate: string }) => {
      const { error } = await supabase.rpc("reactivate_vendor_offer", {
        p_offer_id: offerId,
        p_new_end_date: newEndDate,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-offers"] });
      queryClient.invalidateQueries({ queryKey: ["offers-active"] });
      toast({ title: "Oferta reativada com sucesso" });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao reativar oferta",
        description: error.message || "Tente novamente mais tarde",
        variant: "destructive",
      });
    },
  });
}

export function usePauseOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (offerId: string) => {
      const { error } = await supabase.rpc("pause_vendor_offer" as never, {
        p_offer_id: offerId,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-offers"] });
      queryClient.invalidateQueries({ queryKey: ["offers-active"] });
      toast({ title: "Oferta pausada" });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao pausar oferta",
        description: error.message || "Tente novamente mais tarde",
        variant: "destructive",
      });
    },
  });
}

export function useResumeOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ offerId, newEndDate }: { offerId: string; newEndDate: string }) => {
      const { error } = await supabase.rpc("resume_vendor_offer" as never, {
        p_offer_id: offerId,
        p_new_end_date: newEndDate,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-offers"] });
      queryClient.invalidateQueries({ queryKey: ["offers-active"] });
      toast({ title: "Oferta retomada com sucesso" });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao retomar oferta",
        description: error.message || "Tente novamente mais tarde",
        variant: "destructive",
      });
    },
  });
}
