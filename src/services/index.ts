/**
 * Punto de entrada único de la capa de servicios.
 *
 * La UI importa siempre desde aquí. Para migrar a Cloudflare Workers + D1
 * basta con cambiar las clases instanciadas abajo por implementaciones HTTP
 * que cumplan los mismos contratos.
 */
import type {
  IB2BLeadRepository,
  ICatalogRepository,
  IOrderRepository,
  IUserRepository,
} from './repositories/interfaces';
import {
  LocalB2BLeadRepository,
  LocalCatalogRepository,
  LocalOrderRepository,
  LocalUserRepository,
} from './repositories/localRepositories';

export const catalogRepository: ICatalogRepository = new LocalCatalogRepository();
export const orderRepository: IOrderRepository = new LocalOrderRepository();
export const b2bLeadRepository: IB2BLeadRepository = new LocalB2BLeadRepository();
export const userRepository: IUserRepository = new LocalUserRepository();

export { RepositoryError, isRepositoryError } from './repositories/interfaces';
export type {
  CreateB2BLeadInput,
  CreateOrderInput,
  IB2BLeadRepository,
  ICatalogRepository,
  IOrderRepository,
  IUserRepository,
  ListProductsOptions,
  RegisterUserInput,
  RepositoryErrorCode,
  UpdateUserInput,
} from './repositories/interfaces';

export {
  addToCart,
  clearCart,
  getCartCount,
  getCartItems,
  removeFromCart,
  updateCartItemQuantity,
} from './cart/cartService';

export { ensureSeedData, resetDemoData, SEED_VERSION } from './seed/initialData';
export {
  STORAGE_KEYS,
  STORAGE_PREFIX,
  STORAGE_UPDATED_EVENT,
  onStorageUpdated,
} from './storage/localStorageAdapter';
export type { StorageUpdatedDetail } from './storage/localStorageAdapter';
