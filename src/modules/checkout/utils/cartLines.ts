import type { CartItem, Product } from '../../../shared/types/domain';

export type CartLineIssue = 'missing' | 'inactive' | 'out-of-stock' | 'exceeds-stock';

export interface CartLine {
  item: CartItem;
  product: Product | null;
  /** Subtotal de la línea con el precio vigente (0 si el producto no está disponible). */
  lineTotalCop: number;
  issue: CartLineIssue | null;
}

export interface CartSnapshot {
  lines: CartLine[];
  /** Suma de líneas compradas (productos activos con stock). */
  subtotalCop: number;
  unitCount: number;
  /** true si alguna línea impide confirmar el pedido. */
  hasIssues: boolean;
}

function getIssue(item: CartItem, product: Product | null): CartLineIssue | null {
  if (!product) return 'missing';
  if (!product.active) return 'inactive';
  if (product.stock <= 0) return 'out-of-stock';
  if (item.quantity > product.stock) return 'exceeds-stock';
  return null;
}

/** Cruza el carrito con el catálogo vigente: precios, subtotal y problemas de stock. */
export function buildCartSnapshot(products: Product[], items: CartItem[]): CartSnapshot {
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines = items.map((item): CartLine => {
    const product = byId.get(item.productId) ?? null;
    const issue = getIssue(item, product);
    const purchasable = product !== null && (issue === null || issue === 'exceeds-stock');
    return {
      item,
      product,
      issue,
      lineTotalCop: purchasable ? product.priceCop * item.quantity : 0,
    };
  });

  return {
    lines,
    subtotalCop: lines.reduce((sum, line) => sum + line.lineTotalCop, 0),
    unitCount: lines.reduce((sum, line) => sum + (line.lineTotalCop > 0 ? line.item.quantity : 0), 0),
    hasIssues: lines.some((line) => line.issue !== null),
  };
}
