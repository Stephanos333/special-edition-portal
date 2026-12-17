/**
 * Adaptador de localStorage SSR-safe.
 *
 * - Todas las claves llevan el prefijo `sei_v1_`.
 * - Cada escritura o borrado emite `CustomEvent('sei:storage-updated')` en
 *   `window`, para que las islas React de una misma página se sincronicen.
 * - En SSR / build (sin `window`) las lecturas devuelven el valor por defecto
 *   y las escrituras devuelven `false`, sin lanzar errores.
 */

export const STORAGE_PREFIX = 'sei_v1_';
export const STORAGE_UPDATED_EVENT = 'sei:storage-updated';

/** Claves conocidas (sin prefijo). */
export const STORAGE_KEYS = {
  ageVerified: 'age_verified',
  seedVersion: 'seed_version',
  products: 'products',
  orders: 'orders',
  b2bLeads: 'b2b_leads',
  users: 'users',
  currentUserId: 'current_user_id',
  cart: 'cart',
} as const;

export type KnownStorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export type StorageAction = 'set' | 'remove';

export interface StorageUpdatedDetail {
  /** Clave sin prefijo (ej. "products"). */
  key: string;
  /** Clave completa en localStorage (ej. "sei_v1_products"). */
  fullKey: string;
  action: StorageAction;
}

declare global {
  interface WindowEventMap {
    'sei:storage-updated': CustomEvent<StorageUpdatedDetail>;
  }
}

/** Devuelve la clave completa con prefijo (idempotente). */
export function storageKey(key: string): string {
  return key.startsWith(STORAGE_PREFIX) ? key : `${STORAGE_PREFIX}${key}`;
}

function stripPrefix(fullKey: string): string {
  return fullKey.startsWith(STORAGE_PREFIX) ? fullKey.slice(STORAGE_PREFIX.length) : fullKey;
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    // Acceder a localStorage puede lanzar en navegadores con almacenamiento bloqueado.
    return window.localStorage;
  } catch {
    return null;
  }
}

function emitUpdate(fullKey: string, action: StorageAction): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<StorageUpdatedDetail>(STORAGE_UPDATED_EVENT, {
      detail: { key: stripPrefix(fullKey), fullKey, action },
    }),
  );
}

/** true si hay un localStorage utilizable (navegador). */
export function isStorageAvailable(): boolean {
  return getStorage() !== null;
}

/** Lee y deserializa un valor JSON. Devuelve `fallback` si no existe, es inválido o no hay navegador. */
export function getItem<T>(key: string, fallback: T): T {
  const storage = getStorage();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(storageKey(key));
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** true si la clave existe en localStorage. */
export function hasItem(key: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    return storage.getItem(storageKey(key)) !== null;
  } catch {
    return false;
  }
}

/** Serializa y guarda un valor. Devuelve `false` si no fue posible (SSR, cuota llena, bloqueo). */
export function setItem<T>(key: string, value: T): boolean {
  const storage = getStorage();
  if (!storage) return false;
  const fullKey = storageKey(key);
  try {
    storage.setItem(fullKey, JSON.stringify(value));
  } catch {
    return false;
  }
  emitUpdate(fullKey, 'set');
  return true;
}

/** Elimina una clave. Devuelve `false` si no fue posible. */
export function removeItem(key: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  const fullKey = storageKey(key);
  try {
    storage.removeItem(fullKey);
  } catch {
    return false;
  }
  emitUpdate(fullKey, 'remove');
  return true;
}

/**
 * Suscribe un listener a cambios de almacenamiento: los de esta pestaña
 * (`sei:storage-updated`) y los de otras pestañas (evento nativo `storage`).
 * Devuelve la función para cancelar la suscripción.
 */
export function onStorageUpdated(listener: (detail: StorageUpdatedDetail) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleLocal = (event: CustomEvent<StorageUpdatedDetail>) => listener(event.detail);
  const handleCrossTab = (event: StorageEvent) => {
    if (!event.key || !event.key.startsWith(STORAGE_PREFIX)) return;
    listener({
      key: stripPrefix(event.key),
      fullKey: event.key,
      action: event.newValue === null ? 'remove' : 'set',
    });
  };

  window.addEventListener(STORAGE_UPDATED_EVENT, handleLocal);
  window.addEventListener('storage', handleCrossTab);
  return () => {
    window.removeEventListener(STORAGE_UPDATED_EVENT, handleLocal);
    window.removeEventListener('storage', handleCrossTab);
  };
}
