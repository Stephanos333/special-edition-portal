/**
 * Contenido del módulo de Confianza y Transparencia Legal.
 *
 * Público objetivo de la guía (perfiles del proyecto): el consumidor final
 * (Mateo Sánchez) y el tendero aliado (Don Carlos). Los textos están escritos
 * para ambos, sin nombrarlos en la interfaz.
 */

export type TrustIconName = 'document' | 'shield' | 'stamp' | 'bottle' | 'qr' | 'chat';

/** Íconos de trazo (viewBox 0 0 24 24) usados por TrustStrip, la guía y /transparencia. */
export const TRUST_ICON_PATHS: Readonly<Record<TrustIconName, readonly string[]>> = {
  document: ['M7 3h7l5 5v13H7z', 'M14 3v5h5', 'M10 13h6', 'M10 17h6'],
  shield: ['M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z', 'M9 12l2 2 4-4'],
  stamp: ['M10 4a2 2 0 1 1 4 0v4l1 3h4v4H5v-4h4l1-3z', 'M5 19h14'],
  bottle: ['M9 3h6v3H9z', 'M10 6v3l-3 3v9h10v-9l-3-3V6', 'M7 15h10'],
  qr: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h3v3h-3z', 'M17 17h3v3h-3z'],
  chat: ['M4 5h16v11H9l-5 4z', 'M8 9h8', 'M8 12h5'],
};

export interface TrustPillar {
  id: string;
  title: string;
  /** Texto corto del sello para la banda de la portada. */
  seal: string;
  sealDetail: string;
  icon: TrustIconName;
  summary: string;
  points: readonly string[];
}

export interface VerificationStep {
  step: number;
  title: string;
  description: string;
  /** Señal de alerta que indica que la botella no debe abrirse. */
  alert: string;
  icon: TrustIconName;
}

export interface TrustFaq {
  id: string;
  question: string;
  answer: string;
}

export const TRUST_PILLARS: readonly TrustPillar[] = [
  {
    id: 'formalizacion',
    title: 'Formalización empresarial',
    seal: 'RUT · Cámara de Comercio',
    sealDetail: 'Empresa formal en Medellín',
    icon: 'document',
    summary:
      'Special Edition Imports opera como empresa formal: RUT ante la DIAN y matrícula mercantil en la Cámara de Comercio de Medellín para Antioquia.',
    points: [
      'Factura y respaldo legal en cada venta.',
      'Responsable identificable ante clientes y autoridades.',
      'Ubicación y contacto verificables en Robledo Villa Flora.',
    ],
  },
  {
    id: 'invima',
    title: 'Respaldo sanitario',
    seal: 'Registro INVIMA',
    sealDetail: 'Importador autorizado',
    icon: 'shield',
    summary:
      'Comercializamos producto con Registro Sanitario INVIMA del importador autorizado, trazable desde su ingreso al país.',
    points: [
      'Etiqueta en español con los datos del importador.',
      'Número de registro consultable en la plataforma pública del INVIMA.',
      'Lote identificable en cada botella.',
    ],
  },
  {
    id: 'rentas-antioquia',
    title: 'Cumplimiento departamental',
    seal: 'Estampilla Antioquia',
    sealDetail: 'Rentas Departamentales',
    icon: 'stamp',
    summary:
      'Cada botella cumple con el impuesto al consumo de Rentas Departamentales de Antioquia y lleva la estampilla oficial.',
    points: [
      'Impuesto al consumo liquidado en Antioquia.',
      'Estampilla oficial con código QR o serial verificable.',
      'Producto apto para la venta legal en Medellín.',
    ],
  },
];

export const FORMALIZATION_NOTE = {
  title: 'Nota de transparencia',
  body: 'Este sitio es un prototipo de Special Edition Imports, que se encuentra en etapa de formalización. Los pilares describen el estándar de operación al que nos comprometemos. Los números de RUT, matrícula mercantil, registro INVIMA del importador y soportes de Rentas Departamentales se publicarán en esta página a medida que queden vigentes, y puedes solicitarlos en cualquier momento por WhatsApp.',
} as const;

export const VERIFICATION_STEPS: readonly VerificationStep[] = [
  {
    step: 1,
    title: 'Tapa y sello intactos',
    description:
      'Revisa que la tapa y el sello de seguridad de fábrica estén completos, sin fugas, rasgaduras ni señales de haber sido abiertos.',
    alert: 'Alerta: tapa floja, pegante visible o líquido en el cuello.',
    icon: 'bottle',
  },
  {
    step: 2,
    title: 'Estampilla de Antioquia',
    description:
      'Ubica la estampilla oficial de Rentas Departamentales de Antioquia adherida en el cuello o la tapa de la botella.',
    alert: 'Alerta: sin estampilla, despegada o con señales de reutilización.',
    icon: 'stamp',
  },
  {
    step: 3,
    title: 'Etiqueta, lote y código',
    description:
      'Comprueba que la etiqueta sea nítida, que el lote sea legible y que indique 750 ml y 33 % ABV. Escanea el código QR o revisa el serial de la estampilla.',
    alert: 'Alerta: impresión borrosa, errores de ortografía o un QR que no abre.',
    icon: 'qr',
  },
  {
    step: 4,
    title: 'Confirma con nosotros',
    description:
      'Escríbenos con una foto del sello y la estampilla. Te confirmamos la trazabilidad del lote y el soporte documental de tu compra.',
    alert: 'Hazlo antes de abrir la botella.',
    icon: 'chat',
  },
];

export const TRUST_FAQS: readonly TrustFaq[] = [
  {
    id: 'faq-original',
    question: '¿Cómo sé que mi Fireball es original y no adulterado?',
    answer:
      'Porque llega por un canal formal: importador autorizado con registro INVIMA, impuesto al consumo liquidado en Antioquia y estampilla oficial en cada botella. Antes de abrirla, sigue los 4 pasos de verificación de esta página. Si algo no coincide, no la abras y escríbenos.',
  },
  {
    id: 'faq-san-andres',
    question: '¿Qué diferencia hay con encargarlo a alguien que viaja a San Andrés?',
    answer:
      'Un encargo informal no trae factura, estampilla de Rentas de Antioquia ni trazabilidad del importador, y depende de que alguien viaje. Si la botella llega adulterada o con el sello alterado, no hay a quién reclamar. Con Special Edition Imports compras en Medellín, con soporte documental y entrega en Robledo Villa Flora.',
  },
  {
    id: 'faq-precio-estimado',
    question: '¿Qué significa «precio estimado formalizado»?',
    answer:
      'Es el precio de referencia calculado con los costos de una importación formal: impuestos, estampilla departamental y logística local. Lo mostramos de forma transparente mientras cerramos las tarifas definitivas con el importador, y el valor final se confirma antes de pagar.',
  },
  {
    id: 'faq-sospecha',
    question: '¿Qué hago si algo en la botella no me parece normal?',
    answer:
      'No la abras. Toma fotos de la tapa, el sello y la estampilla y envíalas por WhatsApp. Revisamos el lote con los soportes del importador y te respondemos antes de que la consumas.',
  },
];
