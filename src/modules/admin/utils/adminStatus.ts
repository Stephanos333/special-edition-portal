/** Reglas y estilos de estado compartidos por las pestañas del panel admin. */
import type { B2BLeadStatus, OrderStatus, Product } from '../../../shared/types/domain';

export type StockLevel = 'normal' | 'low' | 'out';

export function getStockLevel(product: Pick<Product, 'stock' | 'minStockAlert'>): StockLevel {
  if (product.stock <= 0) return 'out';
  if (product.stock <= product.minStockAlert) return 'low';
  return 'normal';
}

/** Producto activo que requiere reposición (stock bajo o agotado). */
export function needsRestock(product: Product): boolean {
  return product.active && getStockLevel(product) !== 'normal';
}

export const STOCK_LEVEL_META: Readonly<Record<StockLevel, { label: string; className: string }>> = {
  normal: { label: 'Normal', className: 'bg-background text-primary ring-1 ring-line' },
  low: { label: 'Stock bajo', className: 'bg-warm text-accent ring-1 ring-accent/30' },
  out: { label: 'Agotado', className: 'bg-accent text-white' },
};

export const ORDER_STATUS_STYLES: Readonly<Record<OrderStatus, string>> = {
  Pendiente: 'bg-warm text-accent ring-1 ring-accent/25',
  Confirmado: 'bg-background text-primary ring-1 ring-primary/25',
  Pagado: 'bg-primary/10 text-primary ring-1 ring-primary/30',
  Entregado: 'bg-primary text-white',
};

export const LEAD_STATUS_STYLES: Readonly<Record<B2BLeadStatus, string>> = {
  Nuevo: 'bg-warm text-accent ring-1 ring-accent/25',
  Contactado: 'bg-background text-primary ring-1 ring-primary/25',
  Cotizado: 'bg-primary/10 text-primary ring-1 ring-primary/30',
  Aliado: 'bg-primary text-white',
};

/** Cuenta elementos por una clave (ej. pedidos por estado). */
export function countBy<T, K extends string>(items: readonly T[], getKey: (item: T) => K): Partial<Record<K, number>> {
  const counts: Partial<Record<K, number>> = {};
  for (const item of items) {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
