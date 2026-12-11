/**
 * campaign.ts — Antocarz
 * Fuente de verdad de las campañas visuales temporales (temas de temporada).
 *
 * Cómo funciona (ver BaseLayout.astro):
 *  - `enabled: false` → no se renderiza nada de la campaña (apagado total).
 *  - `enabled: true`  → el HTML incluye la capa decorativa y un script inline
 *    decide en el navegador si se activa según la fecha, poniendo
 *    `data-campaign="<id>"` en <html>. Todo el CSS de la campaña cuelga de ese
 *    atributo, así que fuera de la ventana de fechas el sitio se ve normal
 *    — también en páginas prerenderizadas en build (ej. /productos).
 *  - `?<previewParam>=1` fuerza la campaña y `?<previewParam>=0` la apaga,
 *    para revisarla fuera de fecha o comparar contra la versión normal.
 */

/** Pieza que reemplaza al banner fijo de ofertas (OfertaFija.astro) durante la campaña. */
export interface CampaignBanner {
  src: string;
  srcset: string;
  sizes: string;
  width: number;
  height: number;
  alt: string;
}

/** Gift Card de temporada (sección NavidadGiftCard + franja superior en el home). */
export interface GiftCardConfig {
  /** Montos sugeridos en CLP. El cliente puede pedir otro monto por WhatsApp. */
  amounts: number[];
  /** Monto que aparece seleccionado al cargar. */
  defaultAmount: number;
  /** Beneficios en una línea cada uno. */
  perks: string[];
  /** Letra chica bajo el CTA. */
  terms: string;
}

export interface Campaign {
  id: string;
  enabled: boolean;
  /** Inicio y fin en ISO con zona horaria de Chile. `end` es exclusivo. */
  start: string;
  end: string;
  previewParam: string;
  /** Fuerza el modo oscuro mientras la campaña está activa. */
  forceDark: boolean;
  /** <meta name="theme-color"> mientras la campaña está activa. */
  themeColor?: string;
  /** Una o más piezas; con varias, OfertaFija las rota (crossfade). */
  banners?: CampaignBanner[];
  /** Si viene, el home muestra la Gift Card (franja superior + sección propia). */
  giftCard?: GiftCardConfig;
}

export const HALLOWEEN_2026: Campaign = {
  id: 'halloween',
  enabled: false, // terminó el 1-nov-2026
  start: '2026-10-01T00:00:00-03:00',
  end: '2026-11-01T00:00:00-03:00',
  previewParam: 'halloween',
  forceDark: true,
  themeColor: '#0B0814',
  banners: [{
    // Pieza del cliente v2 (banner_antocarz_halloween_v2.png, 7090px) → versiones optimizadas.
    src: '/slides hero/banner_antocarz_halloween_v2-2560.webp',
    // %20 obligatorio: en srcset un espacio separa la URL del descriptor.
    srcset: '/slides%20hero/banner_antocarz_halloween_v2-1280.webp 1280w, /slides%20hero/banner_antocarz_halloween_v2-2560.webp 2560w',
    sizes: '(min-width: 1248px) 1200px, 100vw',
    width: 2560,
    height: 620,
    alt: 'Ofertas del terror — Revisa las ofertas disponibles en Antocarz',
  }],
};

function navidadBanner(n: number, alt: string): CampaignBanner {
  return {
    src: `/slides hero/banner-diciembre-${n}-2560.webp`,
    srcset: `/slides%20hero/banner-diciembre-${n}-1280.webp 1280w, /slides%20hero/banner-diciembre-${n}-2560.webp 2560w`,
    sizes: '(min-width: 948px) 900px, 100vw',
    width: 2560,
    height: 922,
    alt,
  };
}

export const NAVIDAD_2026: Campaign = {
  id: 'navidad',
  enabled: true,
  // Del viernes 20-nov al domingo 28-dic inclusive (diciembre en Chile = UTC-3).
  start: '2026-11-20T00:00:00-03:00',
  end: '2026-12-29T00:00:00-03:00',
  previewParam: 'navidad',
  forceDark: true,
  themeColor: '#0A1D14',
  // Piezas del cliente (bannerdiciembre{1,2,3}.jpeg, 5906px) → WebP 1280/2560. Rotan en OfertaFija.
  banners: [
    navidadBanner(1, 'Protege tu familia, regala seguridad — Navidad Antocarz Seguridad Automotriz'),
    navidadBanner(2, 'Tu felicidad y tu tranquilidad en nuestras manos — Navidad Antocarz'),
    navidadBanner(3, 'Tu felicidad y tu tranquilidad en nuestras manos — Antocarz Seguridad Automotriz'),
  ],
  // ⚠️ Montos y condiciones PROPUESTOS — confirmar con Jonathan antes de producción.
  giftCard: {
    amounts: [20000, 50000, 100000, 200000],
    defaultAmount: 50000,
    perks: [
      'Sirve para cualquier producto o instalación',
      'Válida en Lautaro 812 y Balmaceda 2033',
      'Física con sobre de regalo, o digital por WhatsApp',
    ],
    terms: 'Vigencia de 6 meses desde la compra. No canjeable por dinero.',
  },
};

/** Momento objetivo del contador regresivo de la campaña de Navidad. */
export const CHRISTMAS_AT = '2026-12-25T00:00:00-03:00';

/** Campaña habilitada (solo una a la vez; la primera de la lista gana). */
export const ACTIVE_CAMPAIGN: Campaign | null =
  [NAVIDAD_2026, HALLOWEEN_2026].find((c) => c.enabled) ?? null;

/** Evaluación en servidor — evita el parpadeo en páginas SSR. */
export function isCampaignLive(campaign: Campaign, url: URL, now: Date = new Date()): boolean {
  const forced = url.searchParams.get(campaign.previewParam);
  if (forced === '1') return true;
  if (forced === '0') return false;
  return now >= new Date(campaign.start) && now < new Date(campaign.end);
}
