/**
 * Contenido del portal de Aliados B2B: licoreras y estancos de Robledo Villa Flora
 * y bares temáticos sanandresanos de Medellín.
 */

/** Íconos de trazo (viewBox 0 0 24 24). */
export interface B2BBenefit {
  id: string;
  title: string;
  description: string;
  icon: readonly string[];
}

export const B2B_BENEFITS: readonly B2BBenefit[] = [
  {
    id: 'exclusividad-zonal',
    title: 'Exclusividad zonal',
    description:
      'Ofrece una referencia que no compite en los anaqueles de supermercados ni estancos vecinos. Te diferencias y sales de la guerra de precios.',
    icon: ['M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z', 'M9.5 10l1.8 1.8L15 8'],
  },
  {
    id: 'tranquilidad-legal',
    title: 'Tranquilidad legal',
    description:
      'Factura formal, registro INVIMA trazable y estampilla oficial de Rentas Departamentales de Antioquia para responder ante cualquier inspección.',
    icon: ['M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z', 'M9 12l2 2 4-4'],
  },
  {
    id: 'rentabilidad',
    title: 'Rentabilidad por botella y shot',
    description:
      'Alto margen vendiendo la botella de 750 ml o sirviendo por shot de 44 ml: cerca de 17 shots por botella.',
    icon: ['M4 19h16', 'M6 16l4-5 3 3 5-7', 'M15 7h3v3'],
  },
  {
    id: 'lotes-flexibles',
    title: 'Lotes flexibles',
    description:
      'Pedidos ajustados a tu rotación real, desde 6 botellas, sin inmovilizar capital.',
    icon: ['M3 8l9-5 9 5-9 5z', 'M3 8v8l9 5 9-5V8', 'M12 13v8'],
  },
];

/** Equivalencia botella / shot para bares y licoreras. */
export const SHOT_EQUIVALENCE = {
  bottleMl: 750,
  shotMl: 44,
  /** 750 / 44 ≈ 17,05 → 17 shots completos. */
  shotsPerBottle: Math.floor(750 / 44),
} as const;

export interface B2BLot {
  id: string;
  name: string;
  bottles: number;
  /** Texto de cantidad, ej. "12 botellas · 1 caja". */
  quantityLabel: string;
  /** true si el lote es "desde" esa cantidad (ej. 24+). */
  openEnded: boolean;
  idealFor: string;
  highlight?: string;
}

export const B2B_LOTS: readonly B2BLot[] = [
  {
    id: 'piloto',
    name: 'Lote Piloto',
    bottles: 6,
    quantityLabel: '6 botellas',
    openEnded: false,
    idealFor: 'Probar la rotación en tu licorera o estanco sin riesgo.',
    highlight: 'Para empezar',
  },
  {
    id: 'estandar',
    name: 'Lote Estándar',
    bottles: 12,
    quantityLabel: '12 botellas · 1 caja',
    openEnded: false,
    idealFor: 'Surtido mensual estable para mostrador y vitrina.',
  },
  {
    id: 'bar',
    name: 'Lote Bar / Alta rotación',
    bottles: 24,
    quantityLabel: '24+ botellas',
    openEnded: true,
    idealFor: 'Bares temáticos sanandresanos y venta por shot de alta rotación.',
  },
];

export const B2B_PRICING_NOTE =
  'Precios mayoristas y márgenes se envían en la cotización formal según volumen.';

/** Valores sugeridos para "Botellas mensuales estimadas" (el último se muestra como "36+"). */
export const MONTHLY_BOTTLE_PRESETS: readonly number[] = [6, 12, 24, 36];

export const B2B_PROCESS_STEPS: readonly { title: string; description: string }[] = [
  {
    title: 'Envías tu solicitud',
    description: 'Cuéntanos de tu negocio y tu rotación estimada. Toma menos de 2 minutos.',
  },
  {
    title: 'Te contactamos por WhatsApp',
    description: 'Validamos tu zona y te explicamos las condiciones del lote que mejor te sirve.',
  },
  {
    title: 'Recibes la cotización formal',
    description: 'Con precios mayoristas, márgenes de referencia y soporte documental del producto.',
  },
];
