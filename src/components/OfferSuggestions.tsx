import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";
import { ThumbsUp, Loader2, Plus, Lightbulb, Pencil, Trash2, X, Check, Sparkles, ImageIcon } from "lucide-react";

interface Suggestion {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string | null;
  city: string | null;
  votes_count: number;
  image_url?: string | null;
  created_at: string;
}

export function OfferSuggestions() {
  const { user, roles } = useAuth();
  const navigate = useNavigate();
  const isVendor = roles.includes("VENDEDOR");
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editImagePreview, setEditImagePreview] = useState<string | null>(null);
  const [editImageRemoved, setEditImageRemoved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // Foto da sugestão/anúncio: JPG, PNG, WEBP ou GIF, até 5 MB.
  // HEIC (foto de iPhone) não é aceito pelo armazenamento.
  const pickImage = (file: File | undefined, setFile: (f: File | null) => void, setPreview: (v: string | null) => void) => {
    if (!file) return;
    const okTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!okTypes.includes(file.type)) {
      toast({ title: "Formato não aceito", description: "Use foto JPG, PNG, WEBP ou GIF. Foto HEIC de iPhone precisa ser convertida ou tirada de novo em JPG.", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Arquivo muito grande", description: "A foto pode ter no máximo 5 MB.", variant: "destructive" });
      return;
    }
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const uploadSuggestionImage = async (file: File): Promise<string> => {
    if (!user) throw new Error("Faça login");
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/gif" ? "gif" : "jpg";
    const path = `${user.id}/suggestions/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("offer-images").upload(path, file, { contentType: file.type });
    if (error) {
      console.error("Erro ao enviar foto da sugestão:", error);
      const msg = (error.message || "").toLowerCase();
      if (msg.includes("row-level security") || msg.includes("violates") || msg.includes("unauthorized") || msg.includes("permission")) {
        throw new Error("O envio da foto ainda não foi liberado para a sua conta. Avise o administrador do Compra Coletiva para liberar e tente de novo depois.");
      }
      if (msg.includes("mime") || msg.includes("invalid") && msg.includes("type")) {
        throw new Error("Formato de foto não aceito. Use JPG, PNG, WEBP ou GIF.");
      }
      if (msg.includes("exceeded") || msg.includes("too large") || msg.includes("payload")) {
        throw new Error("A foto é maior que o limite de 5 MB. Escolha uma foto menor.");
      }
      if (msg.includes("bucket") && msg.includes("not found")) {
        throw new Error("O armazenamento de fotos está indisponível no momento. Avise o administrador e tente mais tarde.");
      }
      throw new Error("Não foi possível enviar a foto agora. Confira sua internet e tente de novo. Se continuar, avise o administrador.");
    }
    return supabase.storage.from("offer-images").getPublicUrl(path).data.publicUrl;
  };

  const profileQuery = useQuery({
    queryKey: ["profile-city", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("city, state")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data as { city: string | null; state: string | null };
    },
  });

  const userCity = profileQuery.data?.city ?? null;

  const suggestionsQuery = useQuery({
    queryKey: ["offer-suggestions", userCity],
    enabled: !!userCity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("offer_suggestions")
        .select("*")
        .eq("city", userCity!)
        .order("votes_count", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Suggestion[];
    },
  });

  // Minhas sugestões em qualquer cidade: se a cidade do perfil for
  // corrigida, a sugestão antiga não pode sumir sem caminho de volta.
  const mySuggestionsQuery = useQuery({
    queryKey: ["my-offer-suggestions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("offer_suggestions")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Suggestion[];
    },
  });

  const myVotesQuery = useQuery({
    queryKey: ["my-suggestion-votes", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("offer_suggestion_votes")
        .select("suggestion_id")
        .eq("user_id", user!.id);
      if (error) throw error;
      return new Set((data ?? []).map((v) => v.suggestion_id));
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Faça login");
      if (!userCity) throw new Error("Defina sua cidade no perfil para sugerir ofertas.");
      const imageUrl = imageFile ? await uploadSuggestionImage(imageFile) : null;
      const { error } = await supabase.from("offer_suggestions").insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        city: userCity,
        image_url: imageUrl,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Sugestão enviada!", description: "Obrigado pela contribuição." });
      setTitle(""); setDescription(""); setCategory(""); setImageFile(null); setImagePreview(null);
      setShowForm(false);
      qc.invalidateQueries({ queryKey: ["offer-suggestions"] });
      qc.invalidateQueries({ queryKey: ["my-offer-suggestions"] });
    },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async (id: string) => {
      const patch: any = {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        category: editCategory.trim() || null,
      };
      if (editImageFile) patch.image_url = await uploadSuggestionImage(editImageFile);
      else if (editImageRemoved) patch.image_url = null;
      const { error } = await supabase.from("offer_suggestions").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Sugestão atualizada!" });
      setEditingId(null); setEditImageFile(null); setEditImagePreview(null); setEditImageRemoved(false);
      qc.invalidateQueries({ queryKey: ["offer-suggestions"] });
      qc.invalidateQueries({ queryKey: ["my-offer-suggestions"] });
    },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  // Move a própria sugestão para a cidade atual do perfil
  // (corrige sugestão criada quando o perfil estava em outra cidade).
  const moveCityMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!userCity) throw new Error("Defina sua cidade no perfil primeiro.");
      const { error } = await supabase
        .from("offer_suggestions")
        .update({ city: userCity })
        .eq("id", id)
        .eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Sugestão movida!", description: `Agora ela aparece em ${userCity}.` });
      qc.invalidateQueries({ queryKey: ["offer-suggestions"] });
      qc.invalidateQueries({ queryKey: ["my-offer-suggestions"] });
    },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("offer_suggestions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Sugestão cancelada." });
      setConfirmDeleteId(null);
      qc.invalidateQueries({ queryKey: ["offer-suggestions"] });
      qc.invalidateQueries({ queryKey: ["my-offer-suggestions"] });
    },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const toggleVote = useMutation({
    mutationFn: async (suggestion: Suggestion) => {
      if (!user) throw new Error("Faça login");
      const has = myVotesQuery.data?.has(suggestion.id);
      if (has) {
        const { error } = await supabase
          .from("offer_suggestion_votes")
          .delete()
          .eq("suggestion_id", suggestion.id)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("offer_suggestion_votes")
          .insert({ suggestion_id: suggestion.id, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["offer-suggestions"] });
      qc.invalidateQueries({ queryKey: ["my-offer-suggestions"] });
      qc.invalidateQueries({ queryKey: ["my-suggestion-votes"] });
    },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const startEdit = (s: Suggestion) => {
    setEditingId(s.id);
    setEditTitle(s.title);
    setEditDescription(s.description ?? "");
    setEditCategory(s.category ?? "");
    setEditImageFile(null);
    setEditImagePreview(s.image_url ?? null);
    setEditImageRemoved(false);
  };

  const suggestions = suggestionsQuery.data ?? [];
  const mySuggestions = mySuggestionsQuery.data ?? [];

  if (profileQuery.isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!userCity) {
    return (
      <Card className="flex flex-col items-center gap-2 p-8 text-center">
        <Lightbulb className="h-10 w-10 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Defina sua cidade no seu perfil para ver e enviar sugestões da sua região.
        </p>
        <Button size="sm" onClick={() => navigate("/profile")}>
          Definir cidade no perfil
        </Button>
      </Card>
    );
  }

  const renderCard = (s: Suggestion) => {
    const voted = myVotesQuery.data?.has(s.id) ?? false;
    const isMine = s.user_id === user?.id;
    const isEditing = editingId === s.id;

    if (isEditing) {
      return (
        <Card key={s.id} className="space-y-3 p-4">
          <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={120} />
          <Textarea
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            maxLength={500}
            rows={3}
          />
          <Input
            value={editCategory}
            onChange={(e) => setEditCategory(e.target.value)}
            maxLength={40}
            placeholder="Categoria (opcional)"
          />
          <div className="space-y-2">
            <input ref={editFileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0], setEditImageFile, setEditImagePreview); setEditImageRemoved(false); e.target.value = ""; }} />
            {editImagePreview ? (
              <div className="relative overflow-hidden rounded-lg border">
                <img src={editImagePreview} alt="Foto do anúncio" className="h-40 w-full object-cover" />
                <div className="absolute bottom-2 right-2 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => editFileInputRef.current?.click()}>Trocar foto</Button>
                  <Button size="sm" variant="destructive" onClick={() => { setEditImageFile(null); setEditImagePreview(null); setEditImageRemoved(true); }}>Remover</Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => editFileInputRef.current?.click()} className="flex h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-primary/50 hover:text-primary">
                <ImageIcon className="h-7 w-7" />
                <span className="text-sm font-medium">Adicionar foto do anúncio</span>
                <span className="text-xs">JPG, PNG, WEBP ou GIF (máx. 5 MB)</span>
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => updateMutation.mutate(s.id)}
              disabled={!editTitle.trim() || updateMutation.isPending}
            >
              {updateMutation.isPending ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Check className="mr-1 h-4 w-4" />
              )}
              Salvar
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
              <X className="mr-1 h-4 w-4" /> Cancelar
            </Button>
          </div>
        </Card>
      );
    }

    return (
      <Card key={s.id} className="flex items-start gap-3 p-4">
        <Button
          variant={voted ? "default" : "outline"}
          size="sm"
          className="flex h-auto flex-col gap-0 px-3 py-2"
          onClick={() => toggleVote.mutate(s)}
          disabled={toggleVote.isPending}
          aria-label={voted ? "Remover curtida" : "Curtir sugestão"}
        >
          <ThumbsUp className="h-4 w-4" />
          <span className="text-xs font-bold">{s.votes_count}</span>
        </Button>
        {s.image_url && (
          <img src={s.image_url} alt={s.title} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold">{s.title}</h4>
          {s.description && (
            <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {s.category && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                {s.category}
              </span>
            )}
            {s.city && (
              <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-secondary">
                📍 {s.city}
              </span>
            )}
            <span>
              {s.votes_count} {s.votes_count === 1 ? "pessoa curtiu" : "pessoas curtiram"}
            </span>
          </div>
          {isMine && s.city && userCity && s.city !== userCity && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => moveCityMutation.mutate(s.id)}
              disabled={moveCityMutation.isPending}
            >
              Mover para {userCity}
            </Button>
          )}
        </div>
        {isMine && (
          <div className="flex flex-col gap-1">
            <Button size="icon" variant="ghost" onClick={() => startEdit(s)} aria-label="Editar">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setConfirmDeleteId(s.id)}
              aria-label="Cancelar"
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}
        {isVendor && !isMine && (
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() =>
              navigate("/vendor/create-offer", {
                state: {
                  sourceSuggestionId: s.id,
                  cloneFrom: { title: s.title, description: s.description, city: s.city, image_url: s.image_url ?? null },
                },
              })
            }
          >
            <Sparkles className="h-4 w-4" /> Criar oferta
          </Button>
        )}
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Sugestões em <span className="font-semibold text-foreground">📍 {userCity}</span>{" "}
          <button
            type="button"
            className="font-semibold text-primary hover:underline"
            onClick={() => navigate("/profile")}
          >
            Alterar cidade
          </button>
        </p>
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>
          <Plus className="mr-1 h-4 w-4" /> Nova
        </Button>
      </div>

      {showForm && (
        <Card className="space-y-3 p-4">
          <Input
            placeholder="Título da sugestão *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
          />
          <Textarea
            placeholder="Descreva a oferta que você gostaria de ver..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            rows={3}
          />
          <Input
            placeholder="Categoria (opcional)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={40}
          />
          <div className="space-y-2">
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0], setImageFile, setImagePreview); e.target.value = ""; }} />
            {imagePreview ? (
              <div className="relative overflow-hidden rounded-lg border">
                <img src={imagePreview} alt="Foto do anúncio" className="h-40 w-full object-cover" />
                <div className="absolute bottom-2 right-2 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>Trocar foto</Button>
                  <Button size="sm" variant="destructive" onClick={() => { setImageFile(null); setImagePreview(null); }}>Remover</Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-primary/50 hover:text-primary">
                <ImageIcon className="h-7 w-7" />
                <span className="text-sm font-medium">Adicionar foto do anúncio</span>
                <span className="text-xs">JPG, PNG, WEBP ou GIF (máx. 5 MB)</span>
              </button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Cidade: <span className="font-semibold">{userCity}</span>
          </p>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!title.trim() || createMutation.isPending}
            className="w-full"
          >
            {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar sugestão
          </Button>
        </Card>
      )}

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:w-auto md:inline-grid">
          <TabsTrigger value="all">Todas ({suggestions.length})</TabsTrigger>
          <TabsTrigger value="mine">Minhas ({mySuggestions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          {suggestionsQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : suggestions.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 p-8 text-center">
              <Lightbulb className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Ainda não há sugestões em {userCity}. Seja o primeiro!
              </p>
            </Card>
          ) : (
            <div className="space-y-3">{suggestions.map(renderCard)}</div>
          )}
        </TabsContent>

        <TabsContent value="mine" className="mt-4">
          {mySuggestions.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 p-8 text-center">
              <Lightbulb className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Você ainda não enviou nenhuma sugestão.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">{mySuggestions.map(renderCard)}</div>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!confirmDeleteId} onOpenChange={(open) => !open && setConfirmDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar sugestão?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A sugestão e todos os votos serão removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDeleteId && deleteMutation.mutate(confirmDeleteId)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cancelar sugestão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
