import { removeFromCart, updateCartItemQuantity } from '../../../services';
import { BRAND, COMMERCE_RULES } from '../../../shared/constants/brand';
import type { CartItem, Product } from '../../../shared/types/domain';
import { formatCop, formatCount } from '../../../shared/utils/format';
import { buildCartSnapshot, type CartLine } from '../utils/cartLines';

interface CartSummaryProps {
  /** Productos del catálogo (incluidos inactivos, para explicar por qué no se pueden comprar). */
  products: Product[];
  items: CartItem[];
}

const ISSUE_MESSAGES = {
  missing: 'Este producto ya no está en el catálogo.',
  inactive: 'Este producto no está disponible por ahora.',
  'out-of-stock': 'Agotado temporalmente.',
} as const;

/** Resumen editable del carrito con subtotal, domicilio de referencia y total estimado. */
export default function CartSummary({ products, items }: CartSummaryProps) {
  const snapshot = buildCartSnapshot(products, items);

  if (items.length === 0) {
    return (
      <section
        aria-labelledby="carrito-vacio"
        className="rounded-3xl bg-surface p-8 text-center shadow-card ring-1 ring-line"
      >
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-warm text-accent">
          <svg className="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 7h12l-1 13H7L6 7Z" />
            <path d="M9 7V6a3 3 0 0 1 6 0v1" />
          </svg>
        </span>
        <h2 id="carrito-vacio" className="mt-4 text-xl font-bold">
          Tu carrito está vacío
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Elige tu Fireball 750 ml original y vuelve aquí para confirmar tu pedido en minutos.
        </p>
        <a
          href="/#catalogo"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-accent px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
        >
          Explorar catálogo
        </a>
      </section>
    );
  }

  const deliveryFeeCop = COMMERCE_RULES.deliveryFeeCop;
  const hasPurchasable = snapshot.subtotalCop > 0;

  return (
    <section
      aria-labelledby="resumen-carrito"
      className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="resumen-carrito" className="text-lg font-bold">
          Tu carrito
        </h2>
        <span className="text-sm text-muted">
          {formatCount(snapshot.unitCount, 'botella', 'botellas')}
        </span>
      </div>

      <ul className="mt-4 divide-y divide-line">
        {snapshot.lines.map((line) => (
          <CartLineRow key={line.item.productId} line={line} />
        ))}
      </ul>

      <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Subtotal</dt>
          <dd className="font-semibold tabular-nums text-primary">{formatCop(snapshot.subtotalCop)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">
            Domicilio de referencia
            <span className="block text-xs">
              {BRAND.location.neighborhood} / {BRAND.location.city}
            </span>
          </dt>
          <dd className="font-semibold tabular-nums text-primary">
            {hasPurchasable ? formatCop(deliveryFeeCop) : '—'}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
          <dt className="text-base font-bold text-primary">Total estimado</dt>
          <dd className="text-2xl font-extrabold tabular-nums text-primary">
            {formatCop(hasPurchasable ? snapshot.subtotalCop + deliveryFeeCop : 0)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        Precios estimados formalizados. El valor final se confirma antes de pagar.
      </p>
    </section>
  );
}

function CartLineRow({ line }: { line: CartLine }) {
  const { item, product, issue } = line;
  const name = product?.name ?? 'Producto no disponible';
  const canEdit = product !== null && (issue === null || issue === 'exceeds-stock');
  const maxStock = product?.stock ?? 0;

  return (
    <li className="flex gap-3 py-4 first:pt-0">
      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-warm">
        {product?.imagePath ? (
          <img
            src={product.imagePath}
            alt=""
            loading="lazy"
            className="h-14 w-auto object-contain"
            onError={(event) => {
              const fallback = product.imageFallbackPath;
              if (fallback && !event.currentTarget.src.endsWith(fallback)) {
                event.currentTarget.src = fallback;
              } else {
                event.currentTarget.style.visibility = 'hidden';
              }
            }}
          />
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-primary">{name}</p>
            {product && (
              <p className="text-xs text-muted">
                {product.volumeMl} ml · {formatCop(product.priceCop)} c/u
              </p>
            )}
          </div>
          <p className="shrink-0 text-sm font-bold tabular-nums text-primary">
            {line.lineTotalCop > 0 ? formatCop(line.lineTotalCop) : '—'}
          </p>
        </div>

        {issue && issue !== 'exceeds-stock' && (
          <p className="mt-1.5 text-xs font-semibold text-accent">{ISSUE_MESSAGES[issue]}</p>
        )}
        {issue === 'exceeds-stock' && (
          <p className="mt-1.5 text-xs font-semibold text-accent">
            Solo quedan {maxStock} unidades.{' '}
            <button
              type="button"
              onClick={() => updateCartItemQuantity(item.productId, maxStock, maxStock)}
              className="underline underline-offset-2"
            >
              Ajustar a {maxStock}
            </button>
          </p>
        )}

        <div className="mt-2 flex items-center justify-between gap-3">
          {canEdit ? (
            <div
              role="group"
              aria-label={`Cantidad de ${name}`}
              className="inline-flex items-center rounded-lg border border-line"
            >
              <button
                type="button"
                aria-label={`Quitar una unidad de ${name}`}
                disabled={item.quantity <= 1}
                onClick={() => updateCartItemQuantity(item.productId, item.quantity - 1, maxStock)}
                className="inline-flex size-9 items-center justify-center rounded-l-lg text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 12h14" />
                </svg>
              </button>
              <output aria-live="polite" className="w-9 text-center text-sm font-bold tabular-nums text-primary">
                {item.quantity}
              </output>
              <button
                type="button"
                aria-label={`Agregar una unidad de ${name}`}
                disabled={item.quantity >= maxStock}
                onClick={() => updateCartItemQuantity(item.productId, item.quantity + 1, maxStock)}
                className="inline-flex size-9 items-center justify-center rounded-r-lg text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </div>
          ) : (
            <span className="text-xs text-muted">Cantidad: {item.quantity}</span>
          )}

          <button
            type="button"
            onClick={() => removeFromCart(item.productId)}
            className="text-xs font-semibold text-muted underline underline-offset-2 transition-colors hover:text-accent"
          >
            Eliminar
          </button>
        </div>
      </div>
    </li>
  );
}
