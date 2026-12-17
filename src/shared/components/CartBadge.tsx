import { useEffect, useState } from 'react';
import { STORAGE_KEYS, getCartCount, onStorageUpdated } from '../../services';

/**
 * Contador del carrito para el header. Se sincroniza con cualquier cambio
 * del carrito en esta pestaña (`sei:storage-updated`) o en otras (`storage`).
 * El enlace contenedor debe tener `position: relative`.
 */
export default function CartBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(getCartCount());
    sync();
    return onStorageUpdated(({ key }) => {
      if (key === STORAGE_KEYS.cart) sync();
    });
  }, []);

  if (count <= 0) return null;

  return (
    <span className="pointer-events-none absolute -top-2 -right-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-white tabular-nums ring-2 ring-surface">
      <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
      <span className="sr-only">{`, ${count} ${count === 1 ? 'unidad' : 'unidades'}`}</span>
    </span>
  );
}
