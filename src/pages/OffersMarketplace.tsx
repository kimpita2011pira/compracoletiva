import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useOffers } from "@/hooks/useOffers";
import { useClosedOffers } from "@/hooks/useClosedOffers";
import type { OfferWithVendor } from "@/hooks/useOffers";
import type { ClosedOfferWithInterest } from "@/hooks/useClosedOffers";
import ReserveOfferModal from "@/components/ReserveOfferModal";
import { useAuth } from "@/hooks/useAuth";
import { authPath } from "@/lib/authRedirect";
import { FavoriteButton } from "@/components/FavoriteButton";
import { AppLayout } from "@/components/AppLayout";
import { SEOHead } from "@/components/SEOHead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Clock,
  ShoppingBag,
  Truck,
  MapPin,
  Flame,
  Tag,
  Store,
  Search,
  SlidersHorizontal,
  X,
  UtensilsCrossed,
  Sparkles,
  Cpu,
  Shirt,
  Home,
  HeartPulse,
  Wrench,
  Package,
  Share2,
  Heart,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SortOption = "ending_soon" | "biggest_discount" | "lowest_price" | "most_popular";
type DeliveryFilter = "all" | "delivery" | "pickup";

const CATEGORY_MAP: Record<string, { label: string; icon: React.ElementType }> = {
  ALIMENTACAO: { label: "Alimentação", icon: UtensilsCrossed },
  BELEZA: { label: "Beleza", icon: Sparkles },
  ELETRONICOS: { label: "Eletrônicos", icon: Cpu },
  MODA: { label: "Moda", icon: Shirt },
  CASA: { label: "Casa", icon: Home },
  SAUDE: { label: "Saúde", icon: HeartPulse },
  SERVICOS: { label: "Serviços", icon: Wrench },
  OUTROS: { label: "Outros", icon: Package },
};

export { CATEGORY_MAP };

export default function OffersMarketplace() {
  const { user } = useAuth();
  const { data: offers, isLoading } = useOffers();
  const { data: closedOffers, isLoading: isLoadingClosed } = useClosedOffers();
  const [activeTab, setActiveTab] = useState<"active" | "closed">("active");
  const [selectedOffer, setSelectedOffer] = useState<OfferWithVendor | null>(null);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("ending_soon");
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilter>("all");
  const [onlyGoalReached, setOnlyGoalReached] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [cityFilter, setCityFilter] = useState<string>("all");

  // Closed tab filters
  const [closedSearch, setClosedSearch] = useState("");
  const [closedCategoryFilter, setClosedCategoryFilter] = useState<string>("all");
  const [closedCityFilter, setClosedCityFilter] = useState<string>("all");
  const [closedStatusFilter, setClosedStatusFilter] = useState<string>("all");
  const [closedPage, setClosedPage] = useState(1);
  const CLOSED_PER_PAGE = 12;

  // Extract unique cities from offers
  const cities = useMemo(() => {
    if (!offers) return [];
    const set = new Set<string>();
    for (const o of offers) {
      if ((o as any).city) set.add((o as any).city);
    }
    return Array.from(set).sort();
  }, [offers]);

  // Extract unique cities from closed offers
  const closedCities = useMemo(() => {
    if (!closedOffers) return [];
    const set = new Set<string>();
    for (const o of closedOffers) {
      if ((o as any).city) set.add((o as any).city);
    }
    return Array.from(set).sort();
  }, [closedOffers]);

  const filteredClosed = useMemo(() => {
    if (!closedOffers) return [];
    let result = [...closedOffers];

    if (closedSearch.trim()) {
      const q = closedSearch.toLowerCase();
      result = result.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.description?.toLowerCase().includes(q) ||
          o.vendors?.company_name?.toLowerCase().includes(q)
      );
    }

    if (closedCategoryFilter !== "all") result = result.filter((o) => o.category === closedCategoryFilter);
    if (closedCityFilter !== "all") result = result.filter((o) => (o as any).city === closedCityFilter);
    if (closedStatusFilter !== "all") {
      if (closedStatusFilter === "EXPIRED") {
        result = result.filter((o) => o.status === "ATIVA" || o.status === "EXPIRADA");
      } else {
        result = result.filter((o) => o.status === closedStatusFilter);
      }
    }

    return result;
  }, [closedOffers, closedSearch, closedCategoryFilter, closedCityFilter, closedStatusFilter]);

  const hasClosedFilters = closedSearch.trim() || closedCategoryFilter !== "all" || closedCityFilter !== "all" || closedStatusFilter !== "all";

  // Reset page when filters change
  const closedFilterKey = `${closedSearch}|${closedCategoryFilter}|${closedCityFilter}|${closedStatusFilter}`;
  const [prevClosedFilterKey, setPrevClosedFilterKey] = useState(closedFilterKey);
  if (closedFilterKey !== prevClosedFilterKey) {
    setPrevClosedFilterKey(closedFilterKey);
    setClosedPage(1);
  }

  const closedTotalPages = Math.max(1, Math.ceil(filteredClosed.length / CLOSED_PER_PAGE));
  const paginatedClosed = filteredClosed.slice((closedPage - 1) * CLOSED_PER_PAGE, closedPage * CLOSED_PER_PAGE);

  const clearClosedFilters = () => {
    setClosedSearch("");
    setClosedCategoryFilter("all");
    setClosedCityFilter("all");
    setClosedStatusFilter("all");
    setClosedPage(1);
  };

  const filtered = useMemo(() => {
    if (!offers) return [];
    let result = [...offers];

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.description?.toLowerCase().includes(q) ||
          o.vendors?.company_name?.toLowerCase().includes(q)
      );
    }

    // Delivery filter
    if (deliveryFilter === "delivery") result = result.filter((o) => o.delivery_available);
    if (deliveryFilter === "pickup") result = result.filter((o) => o.pickup_available);

    // Category filter
    if (categoryFilter !== "all") result = result.filter((o) => o.category === categoryFilter);

    // City filter
    if (cityFilter !== "all") result = result.filter((o) => (o as any).city === cityFilter);

    // Goal reached
    if (onlyGoalReached) result = result.filter((o) => o.sold_quantity >= o.min_quantity);

    // Sort
    result.sort((a, b) => {
      switch (sort) {
        case "ending_soon":
          return new Date(a.end_date).getTime() - new Date(b.end_date).getTime();
        case "biggest_discount": {
          const dA = (a.original_price - a.offer_price) / a.original_price;
          const dB = (b.original_price - b.offer_price) / b.original_price;
          return dB - dA;
        }
        case "lowest_price":
          return a.offer_price - b.offer_price;
        case "most_popular":
          return b.sold_quantity - a.sold_quantity;
        default:
          return 0;
      }
    });

    return result;
  }, [offers, search, sort, deliveryFilter, onlyGoalReached, categoryFilter, cityFilter]);

  const hasActiveFilters = search.trim() || deliveryFilter !== "all" || onlyGoalReached || sort !== "ending_soon" || categoryFilter !== "all" || cityFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setSort("ending_soon");
    setDeliveryFilter("all");
    setOnlyGoalReached(false);
    setCategoryFilter("all");
    setCityFilter("all");
  };

  return (
    <AppLayout title="🔥 Ofertas">
      <SEOHead
        title="Ofertas ativas"
        description="Explore ofertas em grupo na sua cidade. Filtre por categoria, entrega e desconto, e reserve agora para garantir o menor preço da rodada."
        path="/offers"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Ofertas Ativas — Compra Coletiva",
          description: "Galeria de ofertas em compra coletiva disponíveis no marketplace.",
          url: "https://compracoletiva.lovable.app/offers",
        }}
      />
      <main className="container py-8">
        {/* Hero */}
        <div className="mb-8 text-center">
          <h2 className="font-display text-3xl font-bold md:text-4xl">
            Economize com{" "}
            <span className="text-primary">compra coletiva</span>
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-muted-foreground">
            Quanto mais gente compra, maior o desconto! Reserve agora e economize.
          </p>
          {!user && (
            <p className="mx-auto mt-3 max-w-lg rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-sm font-medium text-foreground">
              Você está vendo a vitrine. Cadastre-se grátis para abrir uma oferta e reservar.
            </p>
          )}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "active" | "closed")} className="mb-6">
          <TabsList className="w-full max-w-xs mx-auto grid grid-cols-2">
            <TabsTrigger value="active">🔥 Ofertas Ativas</TabsTrigger>
            <TabsTrigger value="closed" className="gap-1">
              📦 Encerradas
              {closedOffers && closedOffers.length > 0 && (
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0">{closedOffers.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {activeTab === "active" && (
          <>
            {/* Search & Filters */}
            <div className="mb-6 space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar ofertas, produtos ou lojas..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {cities.length > 0 && (
                  <Select value={cityFilter} onValueChange={setCityFilter}>
                    <SelectTrigger className="w-[180px] shrink-0 text-xs gap-1">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      <SelectValue placeholder="Cidade" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas as cidades</SelectItem>
                      {cities && cities.length > 0 && cities.map((city) => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Button
                  variant={showFilters ? "default" : "outline"}
                  size="icon"
                  onClick={() => setShowFilters(!showFilters)}
                  className="shrink-0"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </div>

              {/* Category chips */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                <Button
                  variant={categoryFilter === "all" ? "default" : "outline"}
                  size="sm"
                  className="text-xs shrink-0 gap-1.5"
                  onClick={() => setCategoryFilter("all")}
                >
                  Todas
                </Button>
                {Object.entries(CATEGORY_MAP).map(([key, { label, icon: Icon }]) => (
                  <Button
                    key={key}
                    variant={categoryFilter === key ? "default" : "outline"}
                    size="sm"
                    className="text-xs shrink-0 gap-1.5"
                    onClick={() => setCategoryFilter(key)}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </Button>
                ))}
              </div>

              {showFilters && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 animate-fade-in">
                  <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
                    <SelectTrigger className="w-[170px] text-xs">
                      <SelectValue placeholder="Ordenar por" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ending_soon">Encerrando em breve</SelectItem>
                      <SelectItem value="biggest_discount">Maior desconto</SelectItem>
                      <SelectItem value="lowest_price">Menor preço</SelectItem>
                      <SelectItem value="most_popular">Mais reservados</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={deliveryFilter} onValueChange={(v) => setDeliveryFilter(v as DeliveryFilter)}>
                    <SelectTrigger className="w-[140px] text-xs">
                      <SelectValue placeholder="Entrega" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="delivery">Com entrega</SelectItem>
                      <SelectItem value="pickup">Com retirada</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    variant={onlyGoalReached ? "default" : "outline"}
                    size="sm"
                    className="text-xs gap-1"
                    onClick={() => setOnlyGoalReached(!onlyGoalReached)}
                  >
                    ✅ Meta atingida
                  </Button>

                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground gap-1" onClick={clearFilters}>
                      <X className="h-3 w-3" /> Limpar filtros
                    </Button>
                  )}
                </div>
              )}

              {/* Results count */}
              {!isLoading && offers && (
                <p className="text-xs text-muted-foreground">
                  {filtered.length === offers.length
                    ? `${offers.length} oferta${offers.length !== 1 ? "s" : ""} ativa${offers.length !== 1 ? "s" : ""}`
                    : `${filtered.length} de ${offers.length} oferta${offers.length !== 1 ? "s" : ""}`}
                </p>
              )}
            </div>

            {/* Loading */}
            {isLoading && (
              <div className="flex justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            )}

            {/* Empty state */}
            {!isLoading && filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/30 py-20">
                <ShoppingBag className="mb-4 h-12 w-12 text-muted-foreground/40" />
                <p className="font-display text-lg font-bold text-muted-foreground">
                  {offers && offers.length > 0
                    ? "Nenhuma oferta encontrada com esses filtros"
                    : "Nenhuma oferta ativa no momento"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {offers && offers.length > 0
                    ? "Tente alterar os filtros ou a busca"
                    : "Volte em breve para novas ofertas incríveis!"}
                </p>
                {hasActiveFilters && (
                  <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                )}
              </div>
            )}

            {/* Offers Grid */}
            {filtered.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((offer) => (
                  <OfferCard key={offer.id} offer={offer} onReserve={setSelectedOffer} />
                ))}
              </div>
            )}

            {selectedOffer && (
              <ReserveOfferModal
                offer={selectedOffer}
                open={!!selectedOffer}
                onOpenChange={(open) => !open && setSelectedOffer(null)}
              />
            )}
          </>
        )}

        {activeTab === "closed" && (
          <>
            {/* Search & Filters for closed */}
            <div className="mb-6 space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar ofertas encerradas..."
                    value={closedSearch}
                    onChange={(e) => setClosedSearch(e.target.value)}
                    className="pl-9"
                  />
                  {closedSearch && (
                    <button
                      onClick={() => setClosedSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {closedCities.length > 0 && (
                  <Select value={closedCityFilter} onValueChange={setClosedCityFilter}>
                    <SelectTrigger className="w-[180px] shrink-0 text-xs gap-1">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      <SelectValue placeholder="Cidade" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas as cidades</SelectItem>
                      {closedCities && closedCities.length > 0 && closedCities.map((city) => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Select value={closedStatusFilter} onValueChange={setClosedStatusFilter}>
                  <SelectTrigger className="w-[150px] shrink-0 text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os status</SelectItem>
                    <SelectItem value="VALIDADA">Validada</SelectItem>
                    <SelectItem value="ENCERRADA">Encerrada</SelectItem>
                    <SelectItem value="CANCELADA">Cancelada</SelectItem>
                    <SelectItem value="EXPIRED">Expirada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Category chips */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                <Button
                  variant={closedCategoryFilter === "all" ? "default" : "outline"}
                  size="sm"
                  className="text-xs shrink-0 gap-1.5"
                  onClick={() => setClosedCategoryFilter("all")}
                >
                  Todas
                </Button>
                {Object.entries(CATEGORY_MAP).map(([key, { label, icon: Icon }]) => (
                  <Button
                    key={key}
                    variant={closedCategoryFilter === key ? "default" : "outline"}
                    size="sm"
                    className="text-xs shrink-0 gap-1.5"
                    onClick={() => setClosedCategoryFilter(key)}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </Button>
                ))}
              </div>

              {hasClosedFilters && (
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground gap-1" onClick={clearClosedFilters}>
                  <X className="h-3 w-3" /> Limpar filtros
                </Button>
              )}

              {/* Results count */}
              {!isLoadingClosed && closedOffers && (
                <p className="text-xs text-muted-foreground">
                  {filteredClosed.length === closedOffers.length
                    ? `${closedOffers.length} oferta${closedOffers.length !== 1 ? "s" : ""} encerrada${closedOffers.length !== 1 ? "s" : ""}`
                    : `${filteredClosed.length} de ${closedOffers.length} oferta${closedOffers.length !== 1 ? "s" : ""}`}
                </p>
              )}
            </div>

            {isLoadingClosed && (
              <div className="flex justify-center py-20">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            )}

            {!isLoadingClosed && filteredClosed.length === 0 && (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/30 py-20">
                <Package className="mb-4 h-12 w-12 text-muted-foreground/40" />
                <p className="font-display text-lg font-bold text-muted-foreground">
                  {closedOffers && closedOffers.length > 0
                    ? "Nenhuma oferta encontrada com esses filtros"
                    : "Nenhuma oferta encerrada ainda"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {closedOffers && closedOffers.length > 0
                    ? "Tente alterar os filtros ou a busca"
                    : "As ofertas encerradas aparecerão aqui com o número de interessados"}
                </p>
                {hasClosedFilters && (
                  <Button variant="outline" size="sm" className="mt-4" onClick={clearClosedFilters}>
                    Limpar filtros
                  </Button>
                )}
              </div>
            )}

            {filteredClosed.length > 0 && (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {paginatedClosed.map((offer) => (
                    <ClosedOfferCard key={offer.id} offer={offer} />
                  ))}
                </div>

                {closedTotalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={closedPage <= 1}
                      onClick={() => { setClosedPage((p) => p - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    >
                      Anterior
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Página {closedPage} de {closedTotalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={closedPage >= closedTotalPages}
                      onClick={() => { setClosedPage((p) => p + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    >
                      Próxima
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>
    </AppLayout>
  );
}

function OfferCard({ offer, onReserve }: { offer: OfferWithVendor; onReserve: (offer: OfferWithVendor) => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const openOffer = () =>
    navigate(user ? `/offers/${offer.id}` : authPath(`/offers/${offer.id}`));
  const discount = Math.round(
    ((offer.original_price - offer.offer_price) / offer.original_price) * 100
  );
  const progress = Math.min(
    (offer.sold_quantity / offer.min_quantity) * 100,
    100
  );
  const remaining = Math.max(offer.min_quantity - offer.sold_quantity, 0);
  const endDate = new Date(offer.end_date);
  const now = new Date();
  const hoursLeft = Math.max(
    Math.round((endDate.getTime() - now.getTime()) / (1000 * 60 * 60)),
    0
  );
  const isAlmostDone = hoursLeft <= 24;
  const isGoalReached = offer.sold_quantity >= offer.min_quantity;

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/offers/${offer.id}?v=${Date.now().toString(36)}`; // link novo fura o cache de previa do WhatsApp
    const text = `🔥 ${offer.title} com ${discount}% OFF! De R$ ${offer.original_price.toFixed(2).replace(".", ",")} por R$ ${offer.offer_price.toFixed(2).replace(".", ",")}. Confira:`;
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank");
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer" onClick={openOffer}>
      {/* Image area */}
      <div className="relative h-44 bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10">
        {offer.image_url ? (
          <img
            src={offer.image_url}
            alt={offer.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ShoppingBag className="h-16 w-16 text-primary/20" />
          </div>
        )}

        <Badge className="absolute left-3 top-3 gap-1 bg-accent text-accent-foreground shadow-md text-sm px-2.5 py-1">
          <Tag className="h-3.5 w-3.5" />-{discount}%
        </Badge>

        <FavoriteButton offerId={offer.id} className="absolute right-12 bottom-3 z-10" />
        <button
          onClick={handleShare}
          className="absolute right-3 bottom-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm shadow-md transition-colors hover:bg-card"
          title="Compartilhar"
        >
          <Share2 className="h-4 w-4 text-foreground" />
        </button>

        {isAlmostDone && !isGoalReached && (
          <Badge
            variant="outline"
            className="absolute right-3 top-3 gap-1 border-destructive/50 bg-destructive/90 text-destructive-foreground text-xs"
          >
            <Flame className="h-3 w-3" /> Últimas horas!
          </Badge>
        )}

        {isGoalReached && (
          <Badge className="absolute right-3 top-3 gap-1 bg-success text-success-foreground text-xs">
            ✅ Meta atingida!
          </Badge>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {offer.vendors?.company_name && (
            <>
              <Store className="h-3 w-3" />
              {offer.vendors.company_name}
            </>
          )}
          {(offer as any).city && (
            <>
              {(offer.vendors?.company_name || (offer.category && CATEGORY_MAP[offer.category])) && <span>·</span>}
              <MapPin className="h-3 w-3" />
              {(offer as any).city}
            </>
          )}
          {offer.category && CATEGORY_MAP[offer.category] && (
            <>
              {(offer.vendors?.company_name || (offer as any).city) && <span>·</span>}
              {(() => { const CatIcon = CATEGORY_MAP[offer.category].icon; return <CatIcon className="h-3 w-3" />; })()}
              {CATEGORY_MAP[offer.category].label}
            </>
          )}
        </div>

        <h3 className="font-display text-lg font-bold leading-tight line-clamp-2">
          {offer.title}
        </h3>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-bold text-primary">
            R$ {offer.offer_price.toFixed(2).replace(".", ",")}
          </span>
          <span className="text-sm text-muted-foreground line-through">
            R$ {offer.original_price.toFixed(2).replace(".", ",")}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {offer.sold_quantity}/{offer.min_quantity} reservas
            </span>
            <span
              className={`font-semibold ${isGoalReached ? "text-success" : "text-primary"}`}
            >
              {isGoalReached
                ? "Meta atingida!"
                : `Faltam ${remaining}`}
            </span>
          </div>
          <Progress value={progress} className="h-2.5" />
        </div>

        <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {hoursLeft > 48
              ? `${Math.round(hoursLeft / 24)}d restantes`
              : hoursLeft > 0
                ? `${hoursLeft}h restantes`
                : "Encerrada"}
          </div>
          <div className="flex gap-2">
            {offer.pickup_available && (
              <span className="flex items-center gap-0.5">
                <MapPin className="h-3 w-3" /> Retirada
              </span>
            )}
            {offer.delivery_available && (
              <span className="flex items-center gap-0.5">
                <Truck className="h-3 w-3" /> Entrega
              </span>
            )}
          </div>
        </div>

        <Button className="w-full gap-2 font-bold" size="lg" onClick={(e) => { e.stopPropagation(); if (user) onReserve(offer); else openOffer(); }}>
          <ShoppingBag className="h-4 w-4" /> {user ? "Reservar Agora" : "Cadastre-se para ver a oferta"}
        </Button>
      </div>
    </div>
  );
}

const closedStatusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  VALIDADA: { label: "Validada", variant: "default" },
  CANCELADA: { label: "Cancelada", variant: "destructive" },
  ENCERRADA: { label: "Encerrada", variant: "secondary" },
  EXPIRADA: { label: "Expirada", variant: "secondary" },
};

function ClosedOfferCard({ offer }: { offer: ClosedOfferWithInterest }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const discount = Math.round(
    ((offer.original_price - offer.offer_price) / offer.original_price) * 100
  );
  const cfg = closedStatusLabels[offer.status] ?? closedStatusLabels.ENCERRADA;

  return (
    <div
      className="group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-all hover:shadow-lg hover:-translate-y-1 cursor-pointer opacity-90 hover:opacity-100"
      onClick={() => navigate(user ? `/offers/${offer.id}` : authPath(`/offers/${offer.id}`))}
    >
      {/* Image */}
      <div className="relative h-44 bg-gradient-to-br from-muted/30 to-muted/10">
        {offer.image_url ? (
          <img
            src={offer.image_url}
            alt={offer.title}
            className="h-full w-full object-cover grayscale-[30%]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ShoppingBag className="h-16 w-16 text-muted-foreground/20" />
          </div>
        )}

        <Badge className="absolute left-3 top-3 gap-1 bg-accent text-accent-foreground shadow-md text-sm px-2.5 py-1">
          <Tag className="h-3.5 w-3.5" />-{discount}%
        </Badge>

        <Badge variant={cfg.variant} className="absolute right-3 top-3 text-xs">
          {cfg.label}
        </Badge>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {offer.vendors?.company_name ? (
            <span className="flex items-center gap-1.5">
              <Store className="h-3 w-3" />
              <span>{offer.vendors.company_name}</span>
            </span>
          ) : null}
        </div>

        <h3 className="font-display text-lg font-bold leading-tight line-clamp-2">
          {offer.title}
        </h3>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-bold text-primary">
            R$ {offer.offer_price.toFixed(2).replace(".", ",")}
          </span>
          <span className="text-sm text-muted-foreground line-through">
            R$ {offer.original_price.toFixed(2).replace(".", ",")}
          </span>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          <span className="text-xs text-muted-foreground">
            {`Encerrada em ${new Date(offer.end_date).toLocaleDateString("pt-BR")}`}
          </span>
          <div className="flex items-center gap-1.5">
            <Heart className="h-4 w-4 fill-primary text-primary" />
            <span className="text-sm font-bold text-primary">{offer.interest_count}</span>
            <span className="text-xs text-muted-foreground">{offer.interest_count !== 1 ? "interessados" : "interessado"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
