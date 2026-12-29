import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCityCommission } from "@/lib/publicSettings";
import { useVendor } from "@/hooks/useVendor";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, X, ImageIcon, GripVertical } from "lucide-react";
import { CATEGORY_MAP } from "./OffersMarketplace";
import type { Database } from "@/integrations/supabase/types";

type OfferCategory = Database["public"]["Enums"]["offer_category"];

const MAX_IMAGES = 6;

const makeFormSchema = (isEdit: boolean) => z.object({
  title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
  category: z.string().default("OUTROS"),
  original_price: z.coerce.number().positive("Preço deve ser maior que zero"),
  offer_price: z.coerce.number().positive("Preço deve ser maior que zero"),
  min_quantity: z.coerce.number().int().min(1, "Mínimo de 1"),
  max_per_user: z.coerce.number().int().min(1).optional(),
  end_date: z.string().min(1, "Informe a data de encerramento"),
  delivery_available: z.boolean().default(false),
  delivery_fee: z.coerce.number().min(0).optional(),
  pickup_available: z.boolean().default(true),
  estimated_delivery_time: z.string().optional(),
  delivery_date: z.string().optional(),
  city: z.string().optional(),
}).refine((d) => d.offer_price < d.original_price, {
  message: "Preço da oferta deve ser menor que o preço original",
  path: ["offer_price"],
}).refine((d) => {
  if (!d.delivery_date || isEdit) return true;
  const delivery = new Date(`${d.delivery_date}T23:59:59`);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return delivery >= today;
}, {
  message: "A data de entrega não pode estar no passado",
  path: ["delivery_date"],
}).refine((d) => {
  if (!d.delivery_date || !d.end_date) return true;
  const delivery = new Date(`${d.delivery_date}T23:59:59`);
  return delivery >= new Date(d.end_date);
}, {
  message: "A data de entrega deve ser igual ou depois do encerramento da oferta",
  path: ["delivery_date"],
});

type FormValues = z.infer<ReturnType<typeof makeFormSchema>>;

interface ImageItem {
  id: string;
  file?: File;
  preview: string;
  existingUrl?: string;
}

function toLocalDatetime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function VendorCreateOffer() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id: offerId } = useParams<{ id: string }>();
  const isEdit = !!offerId;
  const cloneData = (location.state as any)?.cloneFrom ?? null;
  const sourceSuggestionId = (location.state as any)?.sourceSuggestionId ?? null;
  const { vendor, isLoading: vendorLoading } = useVendor();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const lastCreatedOfferId = useRef<string | null>(null);

  const { data: existingOffer, isLoading: loadingOffer, isError: offerError } = useQuery({
    queryKey: ["offer-edit", offerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("offers")
        .select("*")
        .eq("id", offerId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: isEdit,
  });

  // Load existing gallery images when editing
  const { data: existingImages } = useQuery({
    queryKey: ["offer-images-edit", offerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("offer_images")
        .select("*")
        .eq("offer_id", offerId!)
        .order("position", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: isEdit,
  });

  const hasSales = isEdit && Number((existingOffer as any)?.sold_quantity ?? 0) > 0;

  const form = useForm<FormValues>({
    resolver: zodResolver(makeFormSchema(isEdit)),
    defaultValues: {
      title: "",
      description: "",
      category: "OUTROS",
      original_price: 0,
      offer_price: 0,
      min_quantity: 1,
      max_per_user: 5,
      end_date: "",
      delivery_available: false,
      delivery_fee: 0,
      pickup_available: true,
      estimated_delivery_time: "",
      delivery_date: "",
      city: "",
    },
  });

  // Watch the city field to compute the real commission for that city
  const watchedCity = form.watch("city") ?? "";
  const effectiveCity = (watchedCity || vendor?.city || "").trim();

  const { data: cityFranchise } = useQuery({
    queryKey: ["franchise-by-city", effectiveCity],
    queryFn: async () => {
      if (!effectiveCity) return null;
      return fetchCityCommission(effectiveCity);
    },
    enabled: !!effectiveCity,
  });

  const totalCommission = cityFranchise ? Number(cityFranchise.commission_rate) : 10;
  const platformCut = cityFranchise ? 1 : 10;
  const franchiseeCut = cityFranchise ? Math.max(0, totalCommission - 1) : 0;
  const vendorCut = Math.max(0, 100 - totalCommission);


  // Populate form when editing
  useEffect(() => {
    if (existingOffer) {
      form.reset({
        title: existingOffer.title,
        description: existingOffer.description ?? "",
        category: existingOffer.category ?? "OUTROS",
        original_price: Number(existingOffer.original_price),
        offer_price: Number(existingOffer.offer_price),
        min_quantity: existingOffer.min_quantity,
        max_per_user: existingOffer.max_per_user ?? undefined,
        end_date: toLocalDatetime(existingOffer.end_date),
        delivery_available: existingOffer.delivery_available ?? false,
        delivery_fee: Number(existingOffer.delivery_fee ?? 0),
        pickup_available: existingOffer.pickup_available ?? true,
        estimated_delivery_time: existingOffer.estimated_delivery_time ?? "",
        delivery_date: (existingOffer as any).delivery_date ?? "",
        city: (existingOffer as any).city ?? "",
      });
    }
  }, [existingOffer, form]);

  // Pre-fill form when cloning from a closed offer
  useEffect(() => {
    if (cloneData && !isEdit) {
      form.reset({
        title: cloneData.title ?? "",
        description: cloneData.description ?? "",
        category: cloneData.category ?? "OUTROS",
        original_price: Number(cloneData.original_price ?? 0),
        offer_price: Number(cloneData.offer_price ?? 0),
        min_quantity: cloneData.min_quantity ?? 1,
        max_per_user: cloneData.max_per_user ?? 5,
        end_date: "",
        delivery_available: cloneData.delivery_available ?? false,
        delivery_fee: Number(cloneData.delivery_fee ?? 0),
        pickup_available: cloneData.pickup_available ?? true,
        estimated_delivery_time: cloneData.estimated_delivery_time ?? "",
        delivery_date: "",
        city: cloneData.city ?? "",
      });
      // Clone main image
      if (cloneData.image_url) {
        setImages([{ id: "cloned-main", preview: cloneData.image_url, existingUrl: cloneData.image_url }]);
      }
    }
  }, [cloneData, isEdit, form]);

  // Auto-fill city from vendor when creating new offer
  useEffect(() => {
    if (!isEdit && !cloneData && vendor && (vendor as any).city && !form.getValues("city")) {
      form.setValue("city", (vendor as any).city);
    }
  }, [vendor, isEdit, cloneData, form]);

  // Populate images from existing offer + gallery
  useEffect(() => {
    if (!isEdit) return;
    const loaded: ImageItem[] = [];
    // Main image from offer
    if (existingOffer?.image_url) {
      loaded.push({ id: "main", preview: existingOffer.image_url, existingUrl: existingOffer.image_url });
    }
    // Gallery images
    if (existingImages) {
      for (const img of existingImages) {
        if (!loaded.some((l) => l.existingUrl === img.image_url)) {
          loaded.push({ id: img.id, preview: img.image_url, existingUrl: img.image_url });
        }
      }
    }
    if (loaded.length > 0) setImages(loaded);
  }, [existingOffer, existingImages, isEdit]);

  const compressImage = async (file: File, maxWidth = 1200, quality = 0.8): Promise<File> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error("Compression failed"));
            resolve(new File([blob], file.name, { type: "image/webp" }));
          },
          "image/webp",
          quality,
        );
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = URL.createObjectURL(file);
    });
  };

  const uploadSingleImage = async (file: File): Promise<string> => {
    if (!vendor) throw new Error("Vendor not found");
    // Use the authenticated user's id for the folder to satisfy storage RLS
    // (policy requires first folder segment === auth.uid()).
    const { data: authData, error: authErr } = await supabase.auth.getUser();
    if (authErr || !authData.user) throw new Error("Sessão expirada. Faça login novamente.");
    const compressed = await compressImage(file);
    const path = `${authData.user.id}/${crypto.randomUUID()}.webp`;
    const { error } = await supabase.storage
      .from("offer-images")
      .upload(path, compressed, { contentType: "image/webp" });
    if (error) {
      console.error("Storage upload error:", error);
      throw error;
    }
    const { data: urlData } = supabase.storage
      .from("offer-images")
      .getPublicUrl(path);
    return urlData.publicUrl;
  };

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (!vendor) throw new Error("Vendor not found");
      setUploading(true);

      try {
        // Upload any new images
        const resolvedImages: string[] = [];
        for (const img of images) {
          if (img.file) {
            const url = await uploadSingleImage(img.file);
            resolvedImages.push(url);
          } else if (img.existingUrl) {
            resolvedImages.push(img.existingUrl);
          }
        }

        const mainImageUrl = resolvedImages[0] || null;

        const payload: any = {
          title: values.title,
          description: values.description || null,
          category: values.category as OfferCategory,
          original_price: values.original_price,
          offer_price: values.offer_price,
          min_quantity: values.min_quantity,
          max_per_user: values.max_per_user || null,
          end_date: new Date(values.end_date).toISOString(),
          image_url: mainImageUrl,
          delivery_available: values.delivery_available,
          delivery_fee: values.delivery_fee || 0,
          pickup_available: values.pickup_available,
          estimated_delivery_time: values.estimated_delivery_time || null,
          delivery_date: values.delivery_date || null,
          city: values.city || null,
        };

        // Oferta com vendas: campos travados vão com o valor original,
        // sem nenhuma diferença de arredondamento/formato.
        if (isEdit && existingOffer && Number((existingOffer as any).sold_quantity ?? 0) > 0) {
          payload.original_price = existingOffer.original_price;
          payload.offer_price = existingOffer.offer_price;
          payload.min_quantity = existingOffer.min_quantity;
          payload.max_per_user = existingOffer.max_per_user;
          payload.end_date = existingOffer.end_date;
          payload.delivery_fee = existingOffer.delivery_fee;
          payload.delivery_date = (existingOffer as any).delivery_date ?? null;
        }

        let savedOfferId = offerId;

        if (isEdit) {
          const { error } = await supabase
            .from("offers")
            .update(payload)
            .eq("id", offerId!);
          if (error) throw error;
        } else {
          const { data, error } = await supabase
            .from("offers")
            .insert({ ...payload, vendor_id: vendor.id, source_suggestion_id: sourceSuggestionId })
            .select("id")
            .single();
          if (error) throw error;
          savedOfferId = data.id;
          lastCreatedOfferId.current = data.id;
        }

        // Save gallery images (delete old, insert new)
        if (savedOfferId) {
          await supabase.from("offer_images").delete().eq("offer_id", savedOfferId);
          if (resolvedImages.length > 0) {
            const rows = resolvedImages.map((url, i) => ({
              offer_id: savedOfferId!,
              image_url: url,
              position: i,
            }));
            const { error: imgError } = await supabase.from("offer_images").insert(rows);
            if (imgError) throw imgError;
          }
        }
      } finally {
        setUploading(false);
      }
    },
    onSuccess: async (_data, _variables, _context) => {
      queryClient.invalidateQueries({ queryKey: ["offers-active"] });
      queryClient.invalidateQueries({ queryKey: ["vendor-offers"] });
      queryClient.invalidateQueries({ queryKey: ["offer-edit", offerId] });
      queryClient.invalidateQueries({ queryKey: ["offer-images"] });

      // Notify interested users when recreating from a closed offer
      if (!isEdit && cloneData?.sourceOfferId && lastCreatedOfferId.current) {
        try {
          await supabase.rpc("notify_interested_users", {
            p_source_offer_id: cloneData.sourceOfferId,
            p_new_offer_id: lastCreatedOfferId.current,
          });
        } catch (e) {
          console.error("Failed to notify interested users:", e);
        }
      }

      toast({ title: isEdit ? "Oferta atualizada! ✅" : "Oferta criada com sucesso! 🎉" });
      navigate("/vendor/my-offers");
    },
    onError: (err: any) => {
      toast({ title: isEdit ? "Erro ao atualizar oferta" : "Erro ao criar oferta", description: err.message, variant: "destructive" });
    },
  });

  const onSubmit = (values: FormValues) => saveMutation.mutate(values);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const available = MAX_IMAGES - images.length;
    if (available <= 0) {
      toast({ title: `Máximo de ${MAX_IMAGES} imagens`, variant: "destructive" });
      return;
    }

    const toAdd = files.slice(0, available);
    const newItems: ImageItem[] = [];

    for (const file of toAdd) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        toast({ title: "Formato não aceito", description: `${file.name}: use JPG, PNG, WEBP ou GIF. Foto HEIC de iPhone precisa ser convertida ou tirada de novo em JPG.`, variant: "destructive" });
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: "Arquivo muito grande", description: `${file.name} excede 5MB`, variant: "destructive" });
        continue;
      }
      newItems.push({
        id: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
      });
    }

    setImages((prev) => [...prev, ...newItems]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    setImages((prev) => {
      const next = [...prev];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };


  if (vendorLoading) {
    return (
      <AppLayout title="Carregando...">
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  if (!vendor || vendor.status !== "APROVADO") {
    return (
      <AppLayout title="Nova Oferta">
        <main className="container max-w-2xl py-6 space-y-4">
          <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate("/vendor")}>
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <p className="font-semibold">
              {!vendor
                ? "Cadastre sua empresa para anunciar"
                : vendor.status === "PENDENTE"
                  ? "Seu cadastro de vendedor está aguardando aprovação"
                  : "Seu cadastro de vendedor não foi aprovado"}
            </p>
            <p className="mt-2 leading-relaxed">
              {!vendor
                ? "Para criar um anúncio com fotos, primeiro cadastre sua empresa. Depois da aprovação do administrador, a opção de criar oferta com imagens aparece aqui."
                : vendor.status === "PENDENTE"
                  ? "Assim que o administrador aprovar sua empresa, você poderá criar o anúncio aqui e adicionar as fotos do produto. Enquanto isso, você já pode deixar a foto pronta em Sugestões, editando sua sugestão."
                  : "Edite os dados da empresa e reenvie para uma nova análise. Depois da aprovação, você poderá criar o anúncio com fotos."}
            </p>
            <Button className="mt-4" size="sm" onClick={() => navigate(!vendor ? "/vendor/onboarding" : "/vendor")}>
              {!vendor ? "Cadastrar empresa" : "Ir para a Área do Vendedor"}
            </Button>
          </div>
        </main>
      </AppLayout>
    );
  }

  if (isEdit && loadingOffer) {
    return (
      <AppLayout title="Carregando...">
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  if (isEdit && (offerError || (existingOffer as any)?.deleted_at)) {
    return (
      <AppLayout title="Editar Oferta">
        <main className="container max-w-2xl py-6 space-y-6">
          <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate("/vendor/my-offers")}>
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
          <p className="text-sm text-muted-foreground">
            Esta oferta não foi encontrada ou foi excluída, por isso não pode ser editada.
          </p>
        </main>
      </AppLayout>
    );
  }

  const pageTitle = isEdit ? "Editar Oferta" : cloneData ? "Recriar Oferta" : "Nova Oferta";
  const pageDesc = isEdit
    ? "Atualize os dados da sua oferta"
    : cloneData
      ? "Dados pré-preenchidos da oferta anterior. Ajuste a data e publique!"
      : "Preencha os dados da sua oferta coletiva";

  return (
    <AppLayout title={pageTitle}>
      <main className="container max-w-2xl py-6 space-y-6">
        <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate("/vendor/my-offers")}>
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>

        <div>
          <h1 className="font-display text-2xl font-bold">{pageTitle}</h1>
          <p className="text-sm text-muted-foreground mt-1">{pageDesc}</p>
        </div>

        {hasSales && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <p className="font-semibold">Esta oferta já tem vendas</p>
            <p className="mt-1 text-xs leading-relaxed">
              Você pode mudar o título, a descrição, a categoria, as fotos, a cidade e as opções de
              entrega/retirada. Preço, meta, limite por pessoa, prazo de encerramento, taxa e data de
              entrega ficam travados para proteger quem já comprou.
            </p>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Title */}
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem>
                <FormLabel>Título *</FormLabel>
                <FormControl><Input placeholder="Ex: Kit 10 coxinhas artesanais" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Description */}
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>Descrição</FormLabel>
                <FormControl><Textarea placeholder="Descreva sua oferta..." rows={3} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Category */}
            <FormField control={form.control} name="category" render={({ field }) => (
              <FormItem>
                <FormLabel>Categoria *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(CATEGORY_MAP).map(([key, { label, icon: Icon }]) => (
                      <SelectItem key={key} value={key}>
                        <span className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          {label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />

            {/* Multi-Image Upload */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Imagens da Oferta</Label>
                <span className="text-xs text-muted-foreground">{images.length}/{MAX_IMAGES}</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={handleFilesChange}
              />

              {/* Image grid */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {images.map((img, index) => (
                    <div key={img.id} className="relative group rounded-lg overflow-hidden border bg-muted aspect-square">
                      <img src={img.preview} alt={`Imagem ${index + 1}`} className="h-full w-full object-cover" />
                      {index === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                          Principal
                        </span>
                      )}
                      <div className="absolute inset-0 bg-background/0 group-hover:bg-background/40 transition-colors flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                        {index > 0 && (
                          <button type="button" onClick={() => moveImage(index, -1)} className="rounded-full bg-background/80 p-1 hover:bg-background">
                            <ChevronLeftIcon className="h-4 w-4" />
                          </button>
                        )}
                        {index < images.length - 1 && (
                          <button type="button" onClick={() => moveImage(index, 1)} className="rounded-full bg-background/80 p-1 hover:bg-background">
                            <ChevronRightIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeImage(img.id)}
                        className="absolute top-1 right-1 rounded-full bg-background/80 p-1 hover:bg-background transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add button */}
              {images.length < MAX_IMAGES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-32 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <ImageIcon className="h-7 w-7" />
                  <span className="text-sm font-medium">
                    {images.length === 0 ? "Clique para enviar imagens" : "Adicionar mais imagens"}
                  </span>
                  <span className="text-xs">JPG, PNG, WEBP ou GIF (máx. 5MB cada) — até {MAX_IMAGES} imagens</span>
                </button>
              )}
            </div>

            {/* City */}
            <FormField control={form.control} name="city" render={({ field }) => (
              <FormItem>
                <FormLabel>Cidade / Localização</FormLabel>
                <FormControl><Input placeholder="Ex: São Paulo, SP" {...field} /></FormControl>
                <FormDescription>Informe a cidade onde a oferta está disponível</FormDescription>
                <FormMessage />
              </FormItem>
            )} />

            {/* Prices */}
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="original_price" render={({ field }) => (
                <FormItem>
                  <FormLabel>Preço Original (R$) *</FormLabel>
                  <FormControl><Input type="number" step="0.01" min="0" disabled={hasSales} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="offer_price" render={({ field }) => (
                <FormItem>
                  <FormLabel>Preço da Oferta (R$) *</FormLabel>
                  <FormControl><Input type="number" step="0.01" min="0" disabled={hasSales} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* Quantities */}
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="min_quantity" render={({ field }) => (
                <FormItem>
                  <FormLabel>Meta Mínima *</FormLabel>
                  <FormControl><Input type="number" min="1" disabled={hasSales} {...field} /></FormControl>
                  <FormDescription>Reservas para validar</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="max_per_user" render={({ field }) => (
                <FormItem>
                  <FormLabel>Máx por Pessoa</FormLabel>
                  <FormControl><Input type="number" min="1" disabled={hasSales} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* End date */}
            <FormField control={form.control} name="end_date" render={({ field }) => (
              <FormItem>
                <FormLabel>Data de Encerramento *</FormLabel>
                <FormControl><Input type="datetime-local" disabled={hasSales} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Delivery options */}
            <div className="rounded-xl border bg-card p-4 space-y-4">
              <p className="font-display font-bold text-sm">Opções de Entrega</p>

              <FormField control={form.control} name="pickup_available" render={({ field }) => (
                <FormItem className="flex items-center justify-between">
                  <Label>Retirada no local</Label>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="delivery_available" render={({ field }) => (
                <FormItem className="flex items-center justify-between">
                  <Label>Entrega disponível</Label>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )} />

              <FormField control={form.control} name="delivery_date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Data de entrega (opcional)</FormLabel>
                  <FormControl><Input type="date" disabled={hasSales} {...field} /></FormControl>
                  <p className="text-xs text-muted-foreground">
                    Dia em que o comprador recebe o produto ou pode retirar. Deixe em branco se ainda não souber.
                  </p>
                  <FormMessage />
                </FormItem>
              )} />

              {form.watch("delivery_available") && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="delivery_fee" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Taxa de Entrega (R$)</FormLabel>
                      <FormControl><Input type="number" step="0.01" min="0" disabled={hasSales} {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="estimated_delivery_time" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prazo Estimado</FormLabel>
                      <FormControl><Input placeholder="Ex: 3-5 dias úteis" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              )}
            </div>

            {/* Commission notice */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              <p className="font-semibold">
                💰 Comissão total: {totalCommission}%
                {effectiveCity ? ` • Cidade: ${effectiveCity}` : ""}
              </p>
              {cityFranchise ? (
                <p className="mt-1 text-xs leading-relaxed">
                  Esta cidade possui uma <strong>franquia ativa</strong>. Quando a oferta for validada, o valor será dividido assim:
                  <br />• <strong>Plataforma:</strong> {platformCut}%
                  <br />• <strong>Franqueado regional:</strong> {franchiseeCut}%
                  <br />• <strong>Você (vendedor):</strong> {vendorCut}% creditados na sua carteira.
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed">
                  Ao validar a oferta (quando a meta mínima for atingida), a plataforma reterá <strong>{platformCut}%</strong> do valor total das vendas como comissão. Você receberá <strong>{vendorCut}%</strong> diretamente na sua carteira de vendedor.
                </p>
              )}
              {!effectiveCity && (
                <p className="mt-1 text-xs italic opacity-80">
                  Defina a cidade da oferta para ver a divisão exata caso haja franquia regional.
                </p>
              )}
            </div>

            <Button type="submit" className="w-full font-bold" size="lg" disabled={saveMutation.isPending || uploading}>
              {(saveMutation.isPending || uploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {uploading ? "Enviando imagens..." : isEdit ? "Salvar Alterações" : "Publicar Oferta"}
            </Button>
          </form>
        </Form>
      </main>
    </AppLayout>
  );
}

// Simple arrow icons for reordering
function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m15 18-6-6 6-6"/>
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m9 18 6-6-6-6"/>
    </svg>
  );
}
