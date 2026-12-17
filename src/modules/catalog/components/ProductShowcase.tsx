import { useEffect, useState } from 'react';
import {
  STORAGE_KEYS,
  catalogRepository,
  getCartItems,
  onStorageUpdated,
} from '../../../services';
import { buildWhatsAppUrl } from '../../../shared/constants/brand';
import type { CartItem, Product } from '../../../shared/types/domain';
import ProductCard from './ProductCard';

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; products: Product[] };

/** Destacados primero; después, orden alfabético. */
function sortProducts(products: Product[]): Product[] {
  return [...products].sort(
    (a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name, 'es'),
  );
}

/**
 * Vitrina del catálogo. Lee productos activos y el carrito, y se actualiza
 * en vivo cuando cambian el stock (admin / checkout) o el carrito.
 */
export default function ProductShowcase() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      try {
        const products = await catalogRepository.listProducts();
        if (active) setState({ status: 'ready', products: sortProducts(products) });
      } catch {
        if (active) setState({ status: 'error' });
      }
    };
    const loadCart = () => setCartItems(getCartItems());

    void loadProducts();
    loadCart();

    const unsubscribe = onStorageUpdated(({ key }) => {
      if (key === STORAGE_KEYS.products) void loadProducts();
      if (key === STORAGE_KEYS.cart) loadCart();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (state.status === 'loading') return <ShowcaseSkeleton />;

  if (state.status === 'error') {
    return (
      <p className="rounded-2xl bg-warm p-5 text-sm text-accent ring-1 ring-accent/15">
        No pudimos cargar el catálogo en este navegador. Recarga la página o verifica que el
        almacenamiento local esté habilitado.
      </p>
    );
  }

  const quantityInCart = (productId: string) =>
    cartItems.find((item) => item.productId === productId)?.quantity ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {state.products.length === 0 && (
        <p className="rounded-3xl bg-surface p-6 text-sm text-muted shadow-card lg:col-span-2">
          Estamos reponiendo la vitrina. Vuelve pronto o escríbenos por WhatsApp.
        </p>
      )}
      {state.products.map((product) => (
        <div key={product.id} className={product.featured ? 'lg:col-span-2' : undefined}>
          <ProductCard product={product} cartQuantity={quantityInCart(product.id)} />
        </div>
      ))}
      <UpcomingEditionsCard />
    </div>
  );
}

function UpcomingEditionsCard() {
  return (
    <aside
      aria-labelledby="proximas-ediciones"
      className="flex h-full flex-col justify-center rounded-3xl border-2 border-dashed border-line bg-surface/60 p-6 sm:p-7"
    >
      <span className="self-start rounded-full bg-background px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-muted">
        Muy pronto
      </span>
      <h3 id="proximas-ediciones" className="mt-4 text-xl font-bold">
        Próximas ediciones especiales
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Fireball 750 ml es la primera edición de nuestra vitrina. Seleccionamos nuevas referencias
        importadas con el mismo estándar: estampilla de Antioquia, soporte del importador y precio
        formal.
      </p>
      <a
        href={buildWhatsAppUrl(
          'Hola, me gustaría sugerir una referencia para las próximas ediciones especiales de Special Edition Imports.',
        )}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
      >
        Sugiere una referencia por WhatsApp
        <span aria-hidden="true">→</span>
      </a>
    </aside>
  );
}

function ShowcaseSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3" aria-busy="true">
      <span className="sr-only" role="status">
        Cargando catálogo…
      </span>
      <div className="animate-pulse overflow-hidden rounded-3xl bg-surface shadow-card md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:col-span-2">
        <div className="aspect-[4/5] bg-warm md:aspect-auto md:min-h-[28rem]" />
        <div className="space-y-4 p-6">
          <div className="h-3 w-1/3 rounded bg-background" />
          <div className="h-8 w-3/4 rounded bg-background" />
          <div className="h-8 w-1/2 rounded bg-background" />
          <div className="h-20 rounded-2xl bg-background" />
          <div className="h-20 rounded-2xl bg-background" />
          <div className="h-12 rounded-xl bg-background" />
        </div>
      </div>
      <div className="hidden animate-pulse rounded-3xl border-2 border-dashed border-line lg:block" />
    </div>
  );
}
