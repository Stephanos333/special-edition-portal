/**
 * Constantes de marca y operación – Special Edition Imports.
 * Fuente única de verdad para textos legales, contacto y paleta.
 */

export const BRAND = {
  name: 'Special Edition Imports',
  shortName: 'SEI',
  tagline: 'Licores importados con trazabilidad formal en Medellín',
  domain: 'https://specialedition.macariz.com',
  location: {
    label: 'Medellín – Robledo Villa Flora',
    neighborhood: 'Robledo Villa Flora',
    city: 'Medellín',
    department: 'Antioquia',
    country: 'Colombia',
  },
  /** Público objetivo B2B vigente (en minúscula para usar dentro de frases). */
  b2bFocus: 'licoreras, estancos y bares temáticos sanandresanos de Medellín',
  whatsapp: {
    /** Número simulado solo para demostración. */
    number: '573000000000',
    isDemo: true,
  },
  /** Mayoría de edad legal en Colombia. */
  legalAgeYears: 18,
} as const;

/** Paleta de marca (espejo de los tokens definidos en src/styles/global.css). */
export const BRAND_COLORS = {
  primary: '#142D4C',
  accent: '#A32A2A',
  background: '#F2F5F8',
  surface: '#FFFFFF',
  warm: '#FDF6F6',
} as const;

export type BrandColorToken = keyof typeof BRAND_COLORS;

/** Leyendas legales obligatorias en Colombia para la comercialización de alcohol. */
export const LEGAL_NOTICES = {
  alcoholHealth: 'El exceso de alcohol es perjudicial para la salud. Ley 30 de 1986.',
  minorsProhibition:
    'Prohíbese el expendio de bebidas embriagantes a menores de edad. Ley 124 de 1994.',
} as const;

export const LEGAL_NOTICE_LIST: readonly string[] = [
  LEGAL_NOTICES.alcoholHealth,
  LEGAL_NOTICES.minorsProhibition,
];

/**
 * Reglas comerciales de la demo. Valores de referencia, ajustables
 * cuando se definan las tarifas reales de domicilio y fidelización.
 */
export const COMMERCE_RULES = {
  currency: 'COP',
  /** Domicilio de referencia dentro de Robledo Villa Flora (valor de demostración). */
  deliveryFeeCop: 6000,
  /** 1 punto de fidelización por cada 1.000 COP de subtotal (solo cuentas registradas). */
  copPerLoyaltyPoint: 1000,
} as const;

/** Opción libre para sectores de Medellín que no están en la lista. */
export const OTHER_NEIGHBORHOOD = 'Otro sector de Medellín';

/** Barrios de entrega en Medellín. El primero es el predeterminado. */
export const SERVICE_NEIGHBORHOODS: readonly string[] = [
  BRAND.location.neighborhood,
  'Robledo Pilarica',
  'Laureles',
  'El Poblado',
  'Belén',
  OTHER_NEIGHBORHOOD,
];

/** Devuelve el barrio final: la opción elegida o el texto libre si es "Otro sector". */
export function resolveNeighborhood(option: string, other: string): string {
  return option === OTHER_NEIGHBORHOOD ? other.trim() : option;
}

/** Inverso de `resolveNeighborhood`: separa un barrio guardado en opción + texto libre. */
export function splitNeighborhood(value: string): { option: string; other: string } {
  if (!value) return { option: SERVICE_NEIGHBORHOODS[0], other: '' };
  return SERVICE_NEIGHBORHOODS.includes(value)
    ? { option: value, other: '' }
    : { option: OTHER_NEIGHBORHOOD, other: value };
}

/** Puntos de fidelización de una compra registrada (regla única para UI y repositorios). */
export function calculateLoyaltyPoints(subtotalCop: number): number {
  return Math.max(0, Math.floor(subtotalCop / COMMERCE_RULES.copPerLoyaltyPoint));
}

/**
 * Construye un enlace de WhatsApp (wa.me) con mensaje opcional.
 * Por defecto apunta al número comercial; `phone` permite escribirle a un
 * cliente o aliado (un celular colombiano de 10 dígitos recibe el prefijo 57).
 */
export function buildWhatsAppUrl(message?: string, phone: string = BRAND.whatsapp.number): string {
  const digits = phone.replace(/\D+/g, '');
  const international = digits.length === 10 && digits.startsWith('3') ? `57${digits}` : digits;
  const base = `https://wa.me/${international}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
