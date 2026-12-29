// Busca de endereço pelo CEP (ViaCEP).
// Retorna null se o CEP não existir ou a busca falhar; nesse caso a
// pessoa preenche/corrige cidade e estado manualmente nos seletores.
export interface CepResult {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export function formatCep(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

export async function lookupCep(value: string): Promise<CepResult | null> {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 8) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.erro || !data.localidade || !data.uf) return null;
    return {
      cep: digits,
      street: data.logradouro || "",
      neighborhood: data.bairro || "",
      city: data.localidade,
      state: data.uf,
    };
  } catch {
    return null;
  }
}
