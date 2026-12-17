/**
 * Implementación local (localStorage) de los contratos de repositorio.
 * Pensada para la demo estática; en Fase 2 se reemplaza por una
 * implementación HTTP contra Cloudflare Workers + D1.
 */
import { COMMERCE_RULES } from '../../shared/constants/brand';
import {
  B2B_BUSINESS_TYPES,
  B2B_LEAD_STATUSES,
  CHECKOUT_MODES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  type B2BLead,
  type B2BLeadStatus,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Product,
  type UserProfile,
} from '../../shared/types/domain';
import { ensureSeedData } from '../seed/initialData';
import {
  STORAGE_KEYS,
  getItem,
  isStorageAvailable,
  removeItem,
  setItem,
} from '../storage/localStorageAdapter';
import {
  RepositoryError,
  type CreateB2BLeadInput,
  type CreateOrderInput,
  type IB2BLeadRepository,
  type ICatalogRepository,
  type IOrderRepository,
  type IUserRepository,
  type ListProductsOptions,
  type RegisterUserInput,
  type UpdateUserInput,
} from './interfaces';

/* ------------------------------------------------------------------ */
/* Utilidades internas                                                 */
/* ------------------------------------------------------------------ */

let seedEnsured = false;

/** Garantiza la semilla una sola vez por carga de página, sin importar qué isla lea primero. */
function ensureReady(): void {
  if (seedEnsured || !isStorageAvailable()) return;
  ensureSeedData();
  seedEnsured = true;
}

function readCollection<T>(key: string): T[] {
  ensureReady();
  const value = getItem<unknown>(key, []);
  return Array.isArray(value) ? (value as T[]) : [];
}

function writeCollection<T>(key: string, items: T[]): void {
  if (!setItem(key, items)) {
    throw new RepositoryError(
      'STORAGE_UNAVAILABLE',
      'No fue posible guardar la información en este navegador.',
      { key },
    );
  }
}

function createId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function byNewest<T extends { createdAt: string }>(a: T, b: T): number {
  return b.createdAt.localeCompare(a.createdAt);
}

function requireText(value: string | undefined, field: string): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) {
    throw new RepositoryError('VALIDATION', `El campo "${field}" es obligatorio.`, { field });
  }
  return trimmed;
}

function optionalText(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireEmail(value: string | undefined, field = 'correo electrónico'): string {
  const email = normalizeEmail(requireText(value, field));
  if (!EMAIL_PATTERN.test(email)) {
    throw new RepositoryError('VALIDATION', 'El correo electrónico no es válido.', { field });
  }
  return email;
}

function requireOneOf<T extends string>(value: string, allowed: readonly T[], field: string): T {
  if (!(allowed as readonly string[]).includes(value)) {
    throw new RepositoryError('VALIDATION', `Valor no permitido para "${field}".`, {
      field,
      value,
      allowed,
    });
  }
  return value as T;
}

function requireInteger(value: number, field: string, { min }: { min?: number } = {}): number {
  if (!Number.isInteger(value) || (min !== undefined && value < min)) {
    throw new RepositoryError('VALIDATION', `El campo "${field}" debe ser un entero válido.`, {
      field,
      value,
    });
  }
  return value;
}

function notFound(entity: string, id: string): RepositoryError {
  return new RepositoryError('NOT_FOUND', `${entity} no encontrado.`, { id });
}

/* ------------------------------------------------------------------ */
/* Catálogo                                                            */
/* ------------------------------------------------------------------ */

const readProducts = () => readCollection<Product>(STORAGE_KEYS.products);
const writeProducts = (products: Product[]) => writeCollection(STORAGE_KEYS.products, products);

export class LocalCatalogRepository implements ICatalogRepository {
  async listProducts({ includeInactive = false }: ListProductsOptions = {}): Promise<Product[]> {
    const products = readProducts();
    return includeInactive ? products : products.filter((product) => product.active);
  }

  async getProductById(id: string): Promise<Product | null> {
    return readProducts().find((product) => product.id === id) ?? null;
  }

  async getProductBySlug(slug: string): Promise<Product | null> {
    return readProducts().find((product) => product.slug === slug) ?? null;
  }

  async listLowStockProducts(): Promise<Product[]> {
    return readProducts().filter(
      (product) => product.active && product.stock <= product.minStockAlert,
    );
  }

  async adjustStock(productId: string, delta: number): Promise<Product> {
    requireInteger(delta, 'ajuste de stock');
    const products = readProducts();
    const index = products.findIndex((product) => product.id === productId);
    if (index === -1) throw notFound('Producto', productId);

    const current = products[index];
    const nextStock = current.stock + delta;
    if (nextStock < 0) {
      throw new RepositoryError('INSUFFICIENT_STOCK', 'El ajuste dejaría el stock en negativo.', {
        productId,
        available: current.stock,
        delta,
      });
    }

    const updated: Product = { ...current, stock: nextStock };
    products[index] = updated;
    writeProducts(products);
    return updated;
  }

  async restock(productId: string, quantity: number): Promise<Product> {
    requireInteger(quantity, 'cantidad a reponer', { min: 1 });
    return this.adjustStock(productId, quantity);
  }
}

/* ------------------------------------------------------------------ */
/* Pedidos                                                             */
/* ------------------------------------------------------------------ */

const readOrders = () => readCollection<Order>(STORAGE_KEYS.orders);
const writeOrders = (orders: Order[]) => writeCollection(STORAGE_KEYS.orders, orders);

const ORDER_CODE_PATTERN = /^SEI-(\d+)$/;

function nextOrderCode(orders: Order[]): string {
  const lastNumber = orders.reduce((max, order) => {
    const match = ORDER_CODE_PATTERN.exec(order.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `SEI-${String(lastNumber + 1).padStart(4, '0')}`;
}

export class LocalOrderRepository implements IOrderRepository {
  async listOrders(): Promise<Order[]> {
    return readOrders().sort(byNewest);
  }

  async getOrderById(id: string): Promise<Order | null> {
    return readOrders().find((order) => order.id === id) ?? null;
  }

  async getOrderByCode(code: string): Promise<Order | null> {
    const normalized = code.trim().toUpperCase();
    return readOrders().find((order) => order.code === normalized) ?? null;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const checkoutMode = requireOneOf(input.checkoutMode, CHECKOUT_MODES, 'modalidad de compra');
    const paymentMethod = requireOneOf(input.paymentMethod, PAYMENT_METHODS, 'método de pago');
    const customerName = requireText(input.customerName, 'nombre');
    const customerPhone = requireText(input.customerPhone, 'teléfono');
    const neighborhood = requireText(input.neighborhood, 'barrio');
    const address = requireText(input.address, 'dirección');
    const customerEmail =
      checkoutMode === 'registered'
        ? requireEmail(input.customerEmail)
        : optionalText(input.customerEmail)?.toLowerCase();

    if (!input.items.length) {
      throw new RepositoryError('VALIDATION', 'El pedido debe incluir al menos un producto.');
    }

    // Agrupa líneas repetidas del mismo producto.
    const quantities = new Map<string, number>();
    for (const item of input.items) {
      requireInteger(item.quantity, 'cantidad', { min: 1 });
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    const products = readProducts();
    const items: OrderItem[] = [];
    for (const [productId, quantity] of quantities) {
      const product = products.find((candidate) => candidate.id === productId);
      if (!product || !product.active) throw notFound('Producto', productId);
      if (product.stock < quantity) {
        throw new RepositoryError(
          'INSUFFICIENT_STOCK',
          `Stock insuficiente para ${product.name}.`,
          { productId, available: product.stock, requested: quantity },
        );
      }
      items.push({
        productId,
        quantity,
        productName: product.name,
        unitPriceCop: product.priceCop,
        lineTotalCop: product.priceCop * quantity,
      });
    }

    const subtotalCop = items.reduce((sum, item) => sum + item.lineTotalCop, 0);
    const deliveryFeeCop = COMMERCE_RULES.deliveryFeeCop;
    const pointsEarned =
      checkoutMode === 'registered'
        ? Math.floor(subtotalCop / COMMERCE_RULES.copPerLoyaltyPoint)
        : 0;

    const orders = readOrders();
    const order: Order = {
      id: createId('ord'),
      code: nextOrderCode(orders),
      createdAt: nowIso(),
      checkoutMode,
      customerName,
      customerPhone,
      customerEmail,
      neighborhood,
      address,
      paymentMethod,
      items,
      subtotalCop,
      deliveryFeeCop,
      totalCop: subtotalCop + deliveryFeeCop,
      status: 'Pendiente',
      pointsEarned,
      notes: optionalText(input.notes),
    };

    // Descuenta stock y registra el pedido; si falla el segundo paso, revierte el primero.
    const updatedProducts = products.map((product) => {
      const quantity = quantities.get(product.id);
      return quantity ? { ...product, stock: product.stock - quantity } : product;
    });
    writeProducts(updatedProducts);
    try {
      writeOrders([order, ...orders]);
    } catch (error) {
      writeProducts(products);
      throw error;
    }

    if (pointsEarned > 0 && customerEmail) {
      creditPointsByEmail(customerEmail, pointsEarned);
    }

    return order;
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const nextStatus = requireOneOf(status, ORDER_STATUSES, 'estado del pedido');
    const orders = readOrders();
    const index = orders.findIndex((order) => order.id === id);
    if (index === -1) throw notFound('Pedido', id);

    const updated: Order = { ...orders[index], status: nextStatus };
    orders[index] = updated;
    writeOrders(orders);
    return updated;
  }
}

/* ------------------------------------------------------------------ */
/* Leads B2B                                                           */
/* ------------------------------------------------------------------ */

const readLeads = () => readCollection<B2BLead>(STORAGE_KEYS.b2bLeads);
const writeLeads = (leads: B2BLead[]) => writeCollection(STORAGE_KEYS.b2bLeads, leads);

export class LocalB2BLeadRepository implements IB2BLeadRepository {
  async listLeads(): Promise<B2BLead[]> {
    return readLeads().sort(byNewest);
  }

  async getLeadById(id: string): Promise<B2BLead | null> {
    return readLeads().find((lead) => lead.id === id) ?? null;
  }

  async createLead(input: CreateB2BLeadInput): Promise<B2BLead> {
    const lead: B2BLead = {
      id: createId('lead'),
      createdAt: nowIso(),
      businessName: requireText(input.businessName, 'nombre del negocio'),
      businessType: requireOneOf(input.businessType, B2B_BUSINESS_TYPES, 'tipo de negocio'),
      contactName: requireText(input.contactName, 'nombre de contacto'),
      phone: requireText(input.phone, 'teléfono'),
      neighborhood: requireText(input.neighborhood, 'barrio'),
      estimatedMonthlyBottles: requireInteger(
        input.estimatedMonthlyBottles,
        'botellas mensuales estimadas',
        { min: 0 },
      ),
      notes: optionalText(input.notes),
      status: 'Nuevo',
    };
    writeLeads([lead, ...readLeads()]);
    return lead;
  }

  async updateLeadStatus(id: string, status: B2BLeadStatus): Promise<B2BLead> {
    const nextStatus = requireOneOf(status, B2B_LEAD_STATUSES, 'estado del lead');
    const leads = readLeads();
    const index = leads.findIndex((lead) => lead.id === id);
    if (index === -1) throw notFound('Lead', id);

    const updated: B2BLead = { ...leads[index], status: nextStatus };
    leads[index] = updated;
    writeLeads(leads);
    return updated;
  }
}

/* ------------------------------------------------------------------ */
/* Usuarios                                                            */
/* ------------------------------------------------------------------ */

const readUsers = () => readCollection<UserProfile>(STORAGE_KEYS.users);
const writeUsers = (users: UserProfile[]) => writeCollection(STORAGE_KEYS.users, users);

function creditPointsByEmail(email: string, points: number): void {
  const users = readUsers();
  const index = users.findIndex((user) => user.email === email);
  if (index === -1) return;
  users[index] = { ...users[index], points: users[index].points + points };
  writeUsers(users);
}

export class LocalUserRepository implements IUserRepository {
  async getCurrentUser(): Promise<UserProfile | null> {
    const currentId = getItem<string | null>(STORAGE_KEYS.currentUserId, null);
    if (!currentId) return null;
    return readUsers().find((user) => user.id === currentId) ?? null;
  }

  async getUserById(id: string): Promise<UserProfile | null> {
    return readUsers().find((user) => user.id === id) ?? null;
  }

  async getUserByEmail(email: string): Promise<UserProfile | null> {
    const normalized = normalizeEmail(email);
    return readUsers().find((user) => user.email === normalized) ?? null;
  }

  async registerUser(input: RegisterUserInput): Promise<UserProfile> {
    const email = requireEmail(input.email);
    const users = readUsers();
    if (users.some((user) => user.email === email)) {
      throw new RepositoryError('CONFLICT', 'Ya existe una cuenta con ese correo.', { email });
    }

    const user: UserProfile = {
      id: createId('usr'),
      name: requireText(input.name, 'nombre'),
      email,
      phone: requireText(input.phone, 'teléfono'),
      neighborhood: requireText(input.neighborhood, 'barrio'),
      points: 0,
      createdAt: nowIso(),
    };
    writeUsers([...users, user]);
    setItem(STORAGE_KEYS.currentUserId, user.id);
    return user;
  }

  async signInByEmail(email: string): Promise<UserProfile | null> {
    const user = await this.getUserByEmail(email);
    if (user) setItem(STORAGE_KEYS.currentUserId, user.id);
    return user;
  }

  async signOut(): Promise<void> {
    removeItem(STORAGE_KEYS.currentUserId);
  }

  async updateProfile(id: string, changes: UpdateUserInput): Promise<UserProfile> {
    const users = readUsers();
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) throw notFound('Usuario', id);

    const current = users[index];
    const email = changes.email !== undefined ? requireEmail(changes.email) : current.email;
    if (email !== current.email && users.some((user) => user.email === email)) {
      throw new RepositoryError('CONFLICT', 'Ya existe una cuenta con ese correo.', { email });
    }

    const updated: UserProfile = {
      ...current,
      name: changes.name !== undefined ? requireText(changes.name, 'nombre') : current.name,
      email,
      phone: changes.phone !== undefined ? requireText(changes.phone, 'teléfono') : current.phone,
      neighborhood:
        changes.neighborhood !== undefined
          ? requireText(changes.neighborhood, 'barrio')
          : current.neighborhood,
    };
    users[index] = updated;
    writeUsers(users);
    return updated;
  }

  async addPoints(id: string, points: number): Promise<UserProfile> {
    requireInteger(points, 'puntos');
    const users = readUsers();
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) throw notFound('Usuario', id);

    const updated: UserProfile = {
      ...users[index],
      points: Math.max(0, users[index].points + points),
    };
    users[index] = updated;
    writeUsers(users);
    return updated;
  }
}
