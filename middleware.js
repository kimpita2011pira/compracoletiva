// Compra Coletiva - previa do link compartilhado da oferta.
// Robos de previa (WhatsApp, Facebook, Instagram, Telegram etc.) nao executam
// o aplicativo, entao recebem aqui um HTML simples com a foto, o titulo e o
// preco da oferta. Pessoas passam direto para o site normal, onde abrir a
// oferta continua pedindo cadastro.

const BOT_UA = /whatsapp|facebookexternalhit|facebot|meta-externalagent|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot|applebot|skypeuripreview|vkshare|redditbot|embedly|instagram/i;

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(value) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n.toFixed(2).replace(".", ",") : "0,00";
}

export const config = {
  matcher: "/offers/:id",
};

export default async function middleware(request) {
  const url = new URL(request.url);
  const ua = request.headers.get("user-agent") || "";
  const forcePreview = url.searchParams.get("previa") === "1";
  if (!forcePreview && !BOT_UA.test(ua)) return; // pessoa: segue para o site

  const origin = url.origin;
  const offerId = url.pathname.split("/").filter(Boolean)[1] || "";
  const fallbackImage = `${origin}/icon-512.png`;
  let title = "Compra Coletiva — Descontos exclusivos em compras em grupo";
  let description =
    "Reserve ofertas em grupo na sua cidade e desbloqueie os menores preços. Cadastre-se grátis.";
  let image = fallbackImage;

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (supabaseUrl && anonKey && /^[0-9a-f-]{36}$/i.test(offerId)) {
    try {
      const headers = { apikey: anonKey, Authorization: `Bearer ${anonKey}` };
      const res = await fetch(
        `${supabaseUrl}/rest/v1/offers?id=eq.${offerId}&select=title,offer_price,original_price,image_url,status,deleted_at&limit=1`,
        { headers },
      );
      if (res.ok) {
        const rows = await res.json();
        const offer = Array.isArray(rows) ? rows[0] : null;
        if (offer && !offer.deleted_at) {
          const original = Number(offer.original_price ?? 0);
          const price = Number(offer.offer_price ?? 0);
          const discount =
            original > 0 && price > 0
              ? Math.max(Math.round(((original - price) / original) * 100), 0)
              : 0;
          title = `${offer.title} | Compra Coletiva`;
          description =
            price > 0
              ? `${discount > 0 ? `${discount}% OFF: de R$ ${money(original)} por ` : "Por "}R$ ${money(price)} no Compra Coletiva. Cadastre-se grátis para ver a oferta e reservar.`
              : "Confira esta oferta no Compra Coletiva. Cadastre-se grátis para ver e reservar.";
          if (offer.image_url) {
            image = offer.image_url;
          } else {
            const imgRes = await fetch(
              `${supabaseUrl}/rest/v1/offer_images?offer_id=eq.${offerId}&select=image_url&order=position.asc&limit=1`,
              { headers },
            );
            if (imgRes.ok) {
              const imgs = await imgRes.json();
              if (Array.isArray(imgs) && imgs[0]?.image_url) image = imgs[0].image_url;
            }
          }
        }
      }
    } catch {
      // Sem dados da oferta, a previa cai na imagem e texto do aplicativo.
    }
  }

  // As fotos das ofertas ficam em WebP, formato que o WhatsApp nao aceita
  // bem na previa do link (ele ignora a foto e mostra a imagem do app).
  // Para o robo, a foto vai convertida para JPG 1200x630, tamanho e formato
  // que WhatsApp/Facebook aceitam. A foto original no site nao muda.
  let imageMeta = "";
  if (image !== fallbackImage) {
    image = `https://images.weserv.nl/?url=${encodeURIComponent(image)}&w=1200&h=630&fit=cover&output=jpg&q=82`;
    imageMeta =
      '<meta property="og:image:type" content="image/jpeg">\n' +
      '<meta property="og:image:width" content="1200">\n' +
      '<meta property="og:image:height" content="630">\n';
  }

  // og:url igual ao link compartilhado (com o parametro novo), senao o
  // WhatsApp volta para o endereco antigo e reaproveita a previa em cache.
  const version = url.searchParams.get("v");
  const pageUrl = `${origin}/offers/${offerId}${version ? `?v=${encodeURIComponent(version)}` : ""}`;
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="Compra Coletiva">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
${imageMeta}<meta property="og:image:alt" content="${esc(title)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(pageUrl)}">
</head>
<body><a href="${esc(pageUrl)}">${esc(title)}</a></body>
</html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
