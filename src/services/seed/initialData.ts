/**
 * Datos semilla de la demo (catálogo, pedido y lead B2B de ejemplo).
 * Se usan factorías para entregar siempre objetos nuevos y evitar mutaciones compartidas.
 */
import { BRAND, COMMERCE_RULES } from '../../shared/constants/brand';
import type { B2BLead, Order, Product, UserProfile } from '../../shared/types/domain';
import {
  STORAGE_KEYS,
  getItem,
  hasItem,
  isStorageAvailable,
  removeItem,
  setItem,
} from '../storage/localStorageAdapter';

/** Incrementar cuando cambie la estructura de la semilla. */
export const SEED_VERSION = 1;

export const SEED_PRODUCT_IDS = {
  fireball750: 'prd_fireball_cinnamon_750',
} as const;

export function createSeedProducts(): Product[] {
  return [
    {
      id: SEED_PRODUCT_IDS.fireball750,
      slug: 'fireball-cinnamon-whisky-750ml',
      name: 'Fireball Cinnamon Whisky',
      subtitle: 'Licor de whisky con canela · 750 ml',
      volumeMl: 750,
      abv: 33,
      priceCop: 129900,
      isEstimatedPrice: true,
      stock: 18,
      minStockAlert: 5,
      imagePath: '/images/fireball-750ml.svg',
      flavorProfile:
        'Canela dulce-picante sobre una base de whisky: entrada dulce, cuerpo suave y un final cálido y especiado.',
      servingTip:
        'Sírvelo en shots bien fríos, directo del congelador. También combina con ginger ale o sidra de manzana.',
      originNote:
        'Licor a base de whisky canadiense con sabor a canela. Producto importado y comercializado con trazabilidad formal en Medellín.',
      featured: true,
      active: true,
    },
  ];
}

export function createSeedOrders(): Order[] {
  const [fireball] = createSeedProducts();
  const quantity = 2;
  const subtotalCop = fireball.priceCop * quantity;
  const deliveryFeeCop = COMMERCE_RULES.deliveryFeeCop;

  return [
    {
      id: 'ord_demo_0001',
      code: 'SEI-0001',
      createdAt: '2026-12-14T23:15:00.000Z',
      checkoutMode: 'guest',
      customerName: 'Cliente Demo Villa Flora',
      customerPhone: '3000000001',
      neighborhood: BRAND.location.neighborhood,
      address: 'Dirección de demostración, Robledo Villa Flora, Medellín',
      paymentMethod: 'Nequi',
      items: [
        {
          productId: fireball.id,
          quantity,
          productName: fireball.name,
          unitPriceCop: fireball.priceCop,
          lineTotalCop: subtotalCop,
        },
      ],
      subtotalCop,
      deliveryFeeCop,
      totalCop: subtotalCop + deliveryFeeCop,
      status: 'Confirmado',
      // Los pedidos como invitado no acumulan puntos.
      pointsEarned: 0,
      notes: 'Pedido simulado generado por la semilla inicial de la demo.',
    },
  ];
}

export function createSeedB2BLeads(): B2BLead[] {
  return [
    {
      id: 'lead_demo_0001',
      createdAt: '2026-12-13T16:40:00.000Z',
      businessName: 'Licorera La Esquina de Villa Flora',
      businessType: 'Licorera',
      contactName: 'Contacto Demo',
      phone: '3000000002',
      neighborhood: BRAND.location.neighborhood,
      estimatedMonthlyBottles: 24,
      notes: 'Interesada en surtido mensual de Fireball 750 ml y material de exhibición.',
      status: 'Nuevo',
    },
  ];
}

export function createSeedUsers(): UserProfile[] {
  return [];
}

const SEED_COLLECTIONS: ReadonlyArray<readonly [key: string, factory: () => unknown]> = [
  [STORAGE_KEYS.products, createSeedProducts],
  [STORAGE_KEYS.orders, createSeedOrders],
  [STORAGE_KEYS.b2bLeads, createSeedB2BLeads],
  [STORAGE_KEYS.users, createSeedUsers],
];

/**
 * Siembra solo las colecciones que aún no existen (no sobrescribe datos del usuario).
 * Devuelve `true` si escribió al menos una colección. Sin navegador no hace nada.
 */
export function ensureSeedData(): boolean {
  if (!isStorageAvailable()) return false;

  let seeded = false;
  for (const [key, factory] of SEED_COLLECTIONS) {
    if (!hasItem(key)) {
      seeded = setItem(key, factory()) || seeded;
    }
  }
  if (getItem<number | null>(STORAGE_KEYS.seedVersion, null) !== SEED_VERSION) {
    setItem(STORAGE_KEYS.seedVersion, SEED_VERSION);
  }
  return seeded;
}

/**
 * Restaura todas las colecciones a la semilla y limpia carrito y sesión demo.
 * Conserva la verificación de edad para no volver a bloquear al usuario.
 */
export function resetDemoData(): void {
  if (!isStorageAvailable()) return;

  for (const [key, factory] of SEED_COLLECTIONS) {
    setItem(key, factory());
  }
  removeItem(STORAGE_KEYS.cart);
  removeItem(STORAGE_KEYS.currentUserId);
  setItem(STORAGE_KEYS.seedVersion, SEED_VERSION);
}
