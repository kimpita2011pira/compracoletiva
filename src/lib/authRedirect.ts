// Visitante vê só a vitrine. Ao tocar numa oferta ou interagir,
// vai para o cadastro/login e depois volta para aquela oferta (returnTo).
export function safeReturnTo(value: string | null | undefined): string | null {
  if (!value) return null;
  // Só caminho interno: começa com "/" e não é "//site-externo".
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.startsWith("/auth")) return null;
  return value;
}

export function authPath(returnTo: string): string {
  const safe = safeReturnTo(returnTo);
  return safe ? `/auth?returnTo=${encodeURIComponent(safe)}` : "/auth";
}
