import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { trustedReturnOrigin, validDepositAmount } from "../_shared/paymentSafety.ts";

const depositSchema = z.object({
  amount: z.number().refine(validDepositAmount, "Informe um valor válido em reais e centavos, a partir de R$ 1,00"),
  method: z.enum(["pix", "card"]),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const MP_TOKEN = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN");
    if (!MP_TOKEN) throw new Error("MERCADO_PAGO_ACCESS_TOKEN not configured");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    // Get user email/profile for MP
    const { data: userData } = await supabase.auth.getUser();
    const email = userData?.user?.email ?? "cliente@email.com";

    const { data: profile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", userId)
      .maybeSingle();

    const fullName = String(profile?.name ?? "").trim();
    const [firstName, ...lastNameParts] = fullName.split(/\s+/).filter(Boolean);
    const payer = {
      email,
      ...(firstName ? { first_name: firstName } : {}),
      ...(lastNameParts.length > 0 ? { last_name: lastNameParts.join(" ") } : {}),
    };

    const parsed = depositSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Informe um valor válido e um método de pagamento" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { amount, method } = parsed.data;

    // Get or create wallet
    const { data: wallet } = await supabase
      .from("wallets")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!wallet) {
      return new Response(JSON.stringify({ error: "Carteira não encontrada" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const webhookUrl = `${SUPABASE_URL}/functions/v1/mercadopago-webhook`;

    if (method === "pix") {
      const externalReference = `deposit-${userId}-${Date.now()}`;

      // Create Pix payment
      const mpRes = await fetch("https://api.mercadopago.com/v1/payments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${MP_TOKEN}`,
          "Content-Type": "application/json",
          "X-Idempotency-Key": `${userId}-${Date.now()}`,
        },
        body: JSON.stringify({
          transaction_amount: Number(amount),
          payment_method_id: "pix",
          description: `Depósito na carteira - R$ ${Number(amount).toFixed(2)}`,
          payer,
          notification_url: webhookUrl,
          external_reference: externalReference,
          metadata: {
            user_id: userId,
            wallet_id: wallet.id,
            type: "deposit",
          },
        }),
      });

      const mpData = await mpRes.json();
      if (!mpRes.ok) {
        console.error("MP Pix error:", JSON.stringify(mpData));
        return new Response(
          JSON.stringify({ error: "Erro ao gerar Pix", details: mpData.message }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({
          payment_id: mpData.id,
          status: mpData.status,
          pix_qr_code: mpData.point_of_interaction?.transaction_data?.qr_code,
          pix_qr_code_base64: mpData.point_of_interaction?.transaction_data?.qr_code_base64,
          pix_copy_paste: mpData.point_of_interaction?.transaction_data?.qr_code,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else if (method === "card") {
      // Create Checkout Pro preference for card payments.
      // Do not pre-fill payer.email here: Mercado Pago disables the final
      // "Pagar" button when the buyer is detected as the same account that
      // owns the seller credential. Leaving the payer open lets checkout use
      // a separate buyer session/email, especially in sandbox tests.
      const safeOrigin = trustedReturnOrigin(req.headers.get("origin"));

      const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${MP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: [
            {
              id: "wallet-deposit",
              title: "Depósito na Carteira",
              description: "Crédito de saldo na carteira Compra Coletiva",
              category_id: "services",
              quantity: 1,
              unit_price: Number(amount),
              currency_id: "BRL",
            },
          ],
          payment_methods: {
            excluded_payment_types: [
              { id: "ticket" },
              { id: "atm" },
              { id: "bank_transfer" },
            ],
            installments: 12,
          },
          back_urls: {
            success: `${safeOrigin}/wallet?status=success`,
            failure: `${safeOrigin}/wallet?status=failure`,
            pending: `${safeOrigin}/wallet?status=pending`,
          },
          notification_url: webhookUrl,
          external_reference: `deposit-${userId}-${Date.now()}`,
          metadata: {
            user_id: userId,
            wallet_id: wallet.id,
            type: "deposit",
          },
        }),

      });

      const mpData = await mpRes.json();
      if (!mpRes.ok) {
        console.error("MP Preference error:", JSON.stringify(mpData));
        return new Response(
          JSON.stringify({ error: "Erro ao criar checkout", details: mpData.message }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const isSandboxToken = MP_TOKEN.startsWith("TEST-");
      const checkoutUrl = isSandboxToken
        ? mpData.sandbox_init_point ?? mpData.init_point
        : mpData.init_point ?? mpData.sandbox_init_point;

      return new Response(
        JSON.stringify({
          preference_id: mpData.id,
          init_point: checkoutUrl,
          sandbox_init_point: mpData.sandbox_init_point,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Método inválido" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
