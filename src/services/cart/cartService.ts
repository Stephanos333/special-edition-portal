/**
 * Carrito de compras ligero sobre localStorage (`sei_v1_cart`).
 *
 * Cada escritura pasa por el adaptador, que emite `sei:storage-updated`;
 * así el badge del header y la vitrina se sincronizan sin acoplarse entre sí.
 * Todas las funciones devuelven el estado persistido tras la operación.
 */
import type { CartItem } from '../../shared/types/domain';
import { STORAGE_KEYS, getItem, removeItem, setItem } from '../storage/localStorageAdapter';

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/** Convierte `maxStock` en un tope entero >= 0, o `undefined` si no aplica. */
function normalizeMaxStock(maxStock?: number): number | undefined {
  if (maxStock === undefined || !Number.isFinite(maxStock)) return undefined;
  return Math.max(0, Math.floor(maxStock));
}

/** Devuelve una copia del carrito con la cantidad indicada (0 elimina la línea), conservando el orden. */
function withQuantity(items: CartItem[], productId: string, quantity: number): CartItem[] {
  if (quantity <= 0) return items.filter((item) => item.productId !== productId);
  const exists = items.some((item) => item.productId === productId);
  return exists
    ? items.map((item) => (item.productId === productId ? { productId, quantity } : item))
    : [...items, { productId, quantity }];
}

function saveCart(items: CartItem[]): CartItem[] {
  setItem(STORAGE_KEYS.cart, items);
  return getCartItems();
}

/** Líneas del carrito. Descarta entradas inválidas y agrupa productos repetidos. */
export function getCartItems(): CartItem[] {
  const raw = getItem<unknown>(STORAGE_KEYS.cart, []);
  if (!Array.isArray(raw)) return [];

  const quantities = new Map<string, number>();
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { productId, quantity } = entry as Partial<CartItem>;
    if (typeof productId !== 'string' || productId === '' || !isPositiveInteger(quantity)) continue;
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }
  return Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }));
}

/** Suma total de unidades en el carrito. */
export function getCartCount(): number {
  return getCartItems().reduce((total, item) => total + item.quantity, 0);
}

/**
 * Suma `quantity` unidades al producto. Si se pasa `maxStock`, el total en el
 * carrito nunca lo supera (y no se reduce si ya estaba por encima).
 */
export function addToCart(productId: string, quantity: number, maxStock?: number): CartItem[] {
  const items = getCartItems();
  if (!productId || !isPositiveInteger(quantity)) return items;

  const current = items.find((item) => item.productId === productId)?.quantity ?? 0;
  const max = normalizeMaxStock(maxStock);
  if (max !== undefined && current >= max) return items;

  const next = max === undefined ? current + quantity : Math.min(current + quantity, max);
  return saveCart(withQuantity(items, productId, next));
}

/** Fija la cantidad exacta del producto (limitada por `maxStock`). Con 0 o menos, lo elimina. */
export function updateCartItemQuantity(
  productId: string,
  quantity: number,
  maxStock?: number,
): CartItem[] {
  const items = getCartItems();
  if (!productId || !Number.isFinite(quantity)) return items;

  const max = normalizeMaxStock(maxStock);
  const requested = Math.floor(quantity);
  const next = max === undefined ? requested : Math.min(requested, max);
  return saveCart(withQuantity(items, productId, next));
}

/** Elimina el producto del carrito. */
export function removeFromCart(productId: string): CartItem[] {
  const items = getCartItems();
  if (!items.some((item) => item.productId === productId)) return items;
  return saveCart(withQuantity(items, productId, 0));
}

/** Vacía el carrito. */
export function clearCart(): void {
  removeItem(STORAGE_KEYS.cart);
}
