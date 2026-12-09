const publishedOrigin = "https://compracoletivapira.com.br";
const returnOrigins = new Set([
  publishedOrigin,
  "https://www.compracoletivapira.com.br",
  "https://compracoletiva.lovable.app",
  "https://id-preview--c83c42ca-04bd-45b7-9981-73fdfe978b0f.lovable.app",
]);

// Origin headers are not authority. Match the entire known origin, never a suffix.
export function trustedReturnOrigin(value: string | null): string {
  return value && returnOrigins.has(value) ? value : publishedOrigin;
}

// Wallet top-ups are custom amounts, not purchases priced by a catalog.
export function validDepositAmount(value: number): boolean {
  const cents = Math.round(value * 100);
  return Number.isFinite(value) && value >= 1 && Number.isSafeInteger(cents)
    && Math.abs(value * 100 - cents) < 0.000001;
}

// Unknown and non-owned IDs reveal exactly the same result.
export function unavailablePayment() {
  return { status: "not_found", credited: false, retryable: true };
}
