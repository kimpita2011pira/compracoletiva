import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { trustedReturnOrigin, unavailablePayment, validDepositAmount } from "../../supabase/functions/_shared/paymentSafety";

type Handler = (request: Request) => Promise<Response>;
// Exercise the actual Deno handler with test-only injected services; no provider charges.
function handlerFor(name: string, client: unknown, fetchMock: unknown, testLog?: { log: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> }) {
  const file = resolve(process.cwd(), `supabase/functions/${name}/index.ts`);
  const source = readFileSync(file, "utf8").replace(/^import .*;\n/gm, "");
  const executable = source.replace(/const corsHeaders = \{[\s\S]*?\};\n/, "");
  const js = ts.transpileModule(executable, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  let handler: Handler | undefined;
  const log = testLog ?? { log: vi.fn(), error: vi.fn() };
  const deno = { env: { get: () => "test-only" }, serve: (fn: Handler) => { handler = fn; } };
  new Function("createClient", "Deno", "fetch", "console", "corsHeaders", "z", "trustedReturnOrigin", "validDepositAmount", "unavailablePayment", "serve", js)(
    () => client, deno, fetchMock, log, {}, z, trustedReturnOrigin, validDepositAmount, unavailablePayment, deno.serve,
  );
  return handler!;
}
function clientFor(wallet = { id: "wallet-1", user_id: "buyer-1", balance: 0 }) {
  const chainFor = (data: unknown) => {
    const chain = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(async () => ({ data })) };
    chain.select.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain);
    return chain;
  };
  return {
    auth: { getClaims: vi.fn(async () => ({ data: { claims: { sub: "buyer-1" } } })), getUser: vi.fn(async () => ({ data: { user: { email: "buyer@example.test" } } })) },
    from: vi.fn((table: string) => chainFor(table === "wallet_transactions" ? null : wallet)),
    rpc: vi.fn(async () => ({ data: true })),
  };
}
const request = (body: unknown, origin?: string) => new Request("https://app.example.test/check", {
  method: "POST", headers: { Authorization: "Bearer test-session", "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify(body),
});

describe("payment security rules", () => {
  it.each(["https://evil.example", "https://compracoletivapira.com.br.evil.example", "https://compracoletivapira.com.br@evil.example", "http://compracoletivapira.com.br", null])("rejects unknown return origin %s", origin => {
    expect(trustedReturnOrigin(origin)).toBe("https://compracoletivapira.com.br");
  });
  it("preserves exact published and preview origins", () => {
    for (const origin of ["https://www.compracoletivapira.com.br", "https://compracoletiva.lovable.app", "https://id-preview--c83c42ca-04bd-45b7-9981-73fdfe978b0f.lovable.app"]) expect(trustedReturnOrigin(origin)).toBe(origin);
  });
  it.each([0, -1, 1.001, NaN, Infinity])("rejects invalid deposit amount %s", amount => expect(validDepositAmount(amount)).toBe(false));
  it.each([1, 20, 37.45, 200])("allows custom wallet deposits %s", amount => expect(validDepositAmount(amount)).toBe(true));
  it("rejects malformed deposits before creating an external charge", async () => {
    const fetchMock = vi.fn();
    const handler = handlerFor("mercadopago-create-payment", clientFor(), fetchMock);
    for (const amount of ["20", 1.001, -1]) expect((await handler(request({ amount, method: "pix" }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("constructs checkout return URLs only on an allowed origin", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ id: "preference", init_point: "https://checkout.example.test" })));
    await handlerFor("mercadopago-create-payment", clientFor(), fetchMock)(request({ amount: 37.45, method: "card" }, "https://evil.example"));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.back_urls.success).toBe("https://compracoletivapira.com.br/wallet?status=success");
    expect(body.items[0].unit_price).toBe(37.45);
  });
  it("unknown and another user's payment are indistinguishable and never credit", async () => {
    const client = clientFor();
    const foreign = vi.fn(async () => new Response(JSON.stringify({ metadata: { user_id: "buyer-2" }, status: "approved" })));
    const missing = vi.fn(async () => new Response("", { status: 404 }));
    const a = await handlerFor("mercadopago-check-payment", client, foreign)(request({ payment_id: "123" }));
    const b = await handlerFor("mercadopago-check-payment", client, missing)(request({ payment_id: "456" }));
    expect(a.status).toBe(b.status);
    expect(await a.json()).toEqual(await b.json());
    expect(client.rpc).not.toHaveBeenCalled();
  });
  it("does not credit a pending payment even when it belongs to the caller", async () => {
    const client = clientFor();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ metadata: { user_id: "buyer-1" }, status: "pending" })));
    expect(await (await handlerFor("mercadopago-check-payment", client, fetchMock)(request({ payment_id: "123" }))).json()).toEqual({ status: "pending", credited: false });
    expect(client.rpc).not.toHaveBeenCalled();
  });
  it("credits only the provider-confirmed amount to the caller's verified wallet", async () => {
    const client = clientFor();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ metadata: { user_id: "buyer-1", wallet_id: "wallet-1" }, status: "approved", transaction_amount: 37.45, payment_method_id: "pix" })));
    await handlerFor("mercadopago-check-payment", client, fetchMock)(request({ payment_id: "123", amount: 999999 }));
    expect(client.rpc).toHaveBeenCalledWith("credit_deposit_once", { p_wallet_id: "wallet-1", p_amount: 37.45, p_description: "Depósito via Pix - MP #123" });
  });
});


describe("notification privacy", () => {
  it("never logs a WhatsApp recipient or provider contact response", async () => {
    const log = { log: vi.fn(), error: vi.fn() };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify("test-only")))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ whatsapp: "11999999999", name: "Private Buyer" }])))
      .mockResolvedValueOnce(new Response(JSON.stringify({ contacts: [{ wa_id: "5511999999999" }], messages: [{ id: "test-message" }] })));
    const handler = handlerFor("send-whatsapp", {}, fetchMock, log);
    await handler(new Request("https://test.example/notify", { method: "POST", headers: { "x-internal-secret": "test-only" }, body: JSON.stringify({ record: { user_id: "buyer", title: "Private title", message: "Private message" } }) }));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const output = JSON.stringify([log.log.mock.calls, log.error.mock.calls]);
    expect(output).not.toContain("11999999999");
    expect(output).not.toContain("Private");
  });
  it("never logs reservation names, outgoing content or provider response bodies", async () => {
    const log = { log: vi.fn(), error: vi.fn() };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify("test-only")))
      .mockResolvedValueOnce(new Response("Private Buyer"));
    const handler = handlerFor("notify-new-vendor", {}, fetchMock, log);
    await handler(new Request("https://test.example/notify", { method: "POST", headers: { "x-internal-secret": "test-only" }, body: JSON.stringify({ event: "new_order_reservation", buyer_name: "Private Buyer", record: { id: "order", quantity: 1, total_price: 5 } }) }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const output = JSON.stringify([log.log.mock.calls, log.error.mock.calls]);
    expect(output).not.toContain("Private Buyer");
    expect(output).not.toContain("buyer_name");
  });
});
