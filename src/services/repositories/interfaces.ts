/**
 * Contratos de repositorio.
 *
 * La UI depende solo de estas interfaces. Hoy se implementan sobre
 * localStorage; en Fase 2 se podrán implementar con `fetch` contra
 * Cloudflare Workers + D1 sin cambiar los componentes. Por eso todos los
 * métodos son asíncronos desde ya.
 */
import type {
  B2BBusinessType,
  B2BLead,
  B2BLeadStatus,
  CartItem,
  CheckoutMode,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  UserProfile,
} from '../../shared/types/domain';

/* ------------------------------------------------------------------ */
/* Errores                                                             */
/* ------------------------------------------------------------------ */

export type RepositoryErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'INSUFFICIENT_STOCK'
  | 'CONFLICT'
  | 'STORAGE_UNAVAILABLE';

export class RepositoryError extends Error {
  readonly code: RepositoryErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: RepositoryErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'RepositoryError';
    this.code = code;
    this.details = details;
  }
}

/** true si `error` es un RepositoryError (opcionalmente, con el código indicado). */
export function isRepositoryError(
  error: unknown,
  code?: RepositoryErrorCode,
): error is RepositoryError {
  return error instanceof RepositoryError && (code === undefined || error.code === code);
}

/* ------------------------------------------------------------------ */
/* DTOs de entrada                                                     */
/* ------------------------------------------------------------------ */

export interface ListProductsOptions {
  /** Incluir productos inactivos (uso administrativo). Por defecto `false`. */
  includeInactive?: boolean;
}

export interface CreateOrderInput {
  checkoutMode: CheckoutMode;
  customerName: string;
  customerPhone: string;
  /** Obligatorio cuando `checkoutMode` es `'registered'`. */
  customerEmail?: string;
  neighborhood: string;
  address: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  notes?: string;
}

export interface CreateB2BLeadInput {
  businessName: string;
  businessType: B2BBusinessType;
  contactName: string;
  phone: string;
  neighborhood: string;
  estimatedMonthlyBottles: number;
  notes?: string;
}

export interface RegisterUserInput {
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
}

export type UpdateUserInput = Partial<RegisterUserInput>;

/* ------------------------------------------------------------------ */
/* Contratos                                                           */
/* ------------------------------------------------------------------ */

export interface ICatalogRepository {
  /** Productos activos (o todos con `includeInactive`). */
  listProducts(options?: ListProductsOptions): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  getProductBySlug(slug: string): Promise<Product | null>;
  /** Productos activos con `stock <= minStockAlert`. */
  listLowStockProducts(): Promise<Product[]>;
  /**
   * Ajuste manual de inventario (positivo o negativo, ej. corrección o merma).
   * Lanza `INSUFFICIENT_STOCK` si el resultado quedaría por debajo de 0.
   */
  adjustStock(productId: string, delta: number): Promise<Product>;
  /** Reposición de inventario: suma `quantity` (> 0) al stock actual. */
  restock(productId: string, quantity: number): Promise<Product>;
}

export interface IOrderRepository {
  /** Pedidos ordenados del más reciente al más antiguo. */
  listOrders(): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | null>;
  getOrderByCode(code: string): Promise<Order | null>;
  /**
   * Crea el pedido en estado `Pendiente`, calcula totales y puntos con los
   * precios vigentes del catálogo y descuenta el stock de cada producto.
   */
  createOrder(input: CreateOrderInput): Promise<Order>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order>;
}

export interface IB2BLeadRepository {
  /** Leads ordenados del más reciente al más antiguo. */
  listLeads(): Promise<B2BLead[]>;
  getLeadById(id: string): Promise<B2BLead | null>;
  /** Crea el lead en estado `Nuevo`. */
  createLead(input: CreateB2BLeadInput): Promise<B2BLead>;
  updateLeadStatus(id: string, status: B2BLeadStatus): Promise<B2BLead>;
}

export interface IUserRepository {
  getCurrentUser(): Promise<UserProfile | null>;
  getUserById(id: string): Promise<UserProfile | null>;
  getUserByEmail(email: string): Promise<UserProfile | null>;
  /** Registra un perfil y lo deja como sesión activa. Lanza `CONFLICT` si el correo existe. */
  registerUser(input: RegisterUserInput): Promise<UserProfile>;
  /** Inicio de sesión de demostración por correo. Devuelve `null` si no existe. */
  signInByEmail(email: string): Promise<UserProfile | null>;
  signOut(): Promise<void>;
  updateProfile(id: string, changes: UpdateUserInput): Promise<UserProfile>;
  /** Suma (o resta, con valor negativo) puntos de fidelización. Nunca deja saldo negativo. */
  addPoints(id: string, points: number): Promise<UserProfile>;
}
