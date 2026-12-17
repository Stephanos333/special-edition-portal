/**
 * Modelo de dominio – Special Edition Imports.
 * Tipos independientes de la persistencia: los usa tanto la implementación
 * local (localStorage) como la futura API sobre Cloudflare Workers + D1.
 */

/** Fecha en formato ISO 8601 (ej. "2026-12-14T23:15:00.000Z"). */
export type ISODateString = string;

/* ------------------------------------------------------------------ */
/* Catálogo                                                            */
/* ------------------------------------------------------------------ */

/** Temas de acento por marca de producto (tokens `--color-<tema>-*` en global.css). */
export type ProductAccentTheme = 'fireball';

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  /** Volumen en mililitros. */
  volumeMl: number;
  /** Grado alcohólico en porcentaje (ej. 33 = 33 % ABV). */
  abv: number;
  /** Precio unitario en pesos colombianos, sin decimales. */
  priceCop: number;
  /** true mientras el precio sea una estimación formalizada y no un precio final. */
  isEstimatedPrice: boolean;
  stock: number;
  /** Umbral a partir del cual el panel admin alerta stock bajo. */
  minStockAlert: number;
  /** Ruta pública relativa (ej. "/images/fireball-bottle-750ml.png"). */
  imagePath: string;
  /** Imagen de respaldo si `imagePath` no carga (ej. ilustración SVG). */
  imageFallbackPath?: string;
  /** Imagen opcional que ilustra la recomendación de servicio. */
  servingImagePath?: string;
  /** Acento visual propio de la marca del producto (uso puntual dentro de su ficha). */
  accentTheme?: ProductAccentTheme;
  flavorProfile: string;
  servingTip: string;
  originNote: string;
  featured: boolean;
  active: boolean;
}

/* ------------------------------------------------------------------ */
/* Carrito y pedidos                                                   */
/* ------------------------------------------------------------------ */

export interface CartItem {
  productId: string;
  quantity: number;
}

/**
 * Línea de pedido: extiende CartItem con una copia del nombre y del precio
 * vigentes al comprar, para que el histórico no cambie si el catálogo cambia.
 */
export interface OrderItem extends CartItem {
  productName: string;
  unitPriceCop: number;
  lineTotalCop: number;
}

export const ORDER_STATUSES = ['Pendiente', 'Confirmado', 'Pagado', 'Entregado'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ['Nequi', 'CodigoQR', 'WhatsApp'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Etiquetas visibles de cada método de pago. */
export const PAYMENT_METHOD_LABELS: Readonly<Record<PaymentMethod, string>> = {
  Nequi: 'Nequi',
  CodigoQR: 'Código QR',
  WhatsApp: 'WhatsApp',
};

export const CHECKOUT_MODES = ['guest', 'registered'] as const;
export type CheckoutMode = (typeof CHECKOUT_MODES)[number];

export interface Order {
  id: string;
  /** Código legible para el cliente (ej. "SEI-0001"). */
  code: string;
  createdAt: ISODateString;
  checkoutMode: CheckoutMode;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  neighborhood: string;
  address: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  subtotalCop: number;
  deliveryFeeCop: number;
  totalCop: number;
  status: OrderStatus;
  pointsEarned: number;
  notes?: string;
}

/* ------------------------------------------------------------------ */
/* Aliados B2B                                                         */
/* ------------------------------------------------------------------ */

export const B2B_LEAD_STATUSES = ['Nuevo', 'Contactado', 'Cotizado', 'Aliado'] as const;
export type B2BLeadStatus = (typeof B2B_LEAD_STATUSES)[number];

export const B2B_BUSINESS_TYPES = ['Licorera', 'Estanco', 'Bar Sanandresano', 'Otro'] as const;
export type B2BBusinessType = (typeof B2B_BUSINESS_TYPES)[number];

export interface B2BLead {
  id: string;
  createdAt: ISODateString;
  businessName: string;
  businessType: B2BBusinessType;
  contactName: string;
  phone: string;
  neighborhood: string;
  estimatedMonthlyBottles: number;
  notes?: string;
  status: B2BLeadStatus;
}

/* ------------------------------------------------------------------ */
/* Usuarios                                                            */
/* ------------------------------------------------------------------ */

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  /** Puntos de fidelización acumulados. */
  points: number;
  createdAt: ISODateString;
}
