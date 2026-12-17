import { useId, useState } from 'react';
import { catalogRepository, isRepositoryError } from '../../../services';
import type { Product } from '../../../shared/types/domain';
import { formatCop, formatCount } from '../../../shared/utils/format';
import { STOCK_LEVEL_META, getStockLevel } from '../utils/adminStatus';
import { EmptyState, NoticeBar, StatusBadge, type AdminNotice } from './AdminControls';

interface InventoryTabProps {
  products: Product[];
}

const QUICK_RESTOCK = [6, 12] as const;
const MAX_MOVEMENT = 999;

/** Pestaña "Inventario": stock por producto, reposición y ajustes. */
export default function InventoryTab({ products }: InventoryTabProps) {
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  if (products.length === 0) {
    return <EmptyState title="No hay productos en el catálogo" description="Restaura los datos de prueba para recuperar el producto semilla." />;
  }

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-xl bg-background p-3 text-sm text-ink ring-1 ring-line">
        <svg className="mt-0.5 size-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
        <span>
          Cualquier cambio de stock se refleja al instante en la{' '}
          <a href="/#catalogo" className="font-semibold text-primary underline underline-offset-2">
            vitrina pública
          </a>{' '}
          y en el checkout.
        </span>
      </p>
      <NoticeBar notice={notice} onDismiss={() => setNotice(null)} />

      <ul className="space-y-3">
        {products.map((product) => (
          <InventoryRow key={product.id} product={product} onNotice={setNotice} />
        ))}
      </ul>
    </div>
  );
}

function ProductThumbnail({ product }: { product: Product }) {
  const [src, setSrc] = useState<string | null>(product.imagePath || product.imageFallbackPath || null);

  if (!src) {
    return (
      <span className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-bold text-white" aria-hidden="true">
        SEI
      </span>
    );
  }

  return (
    <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-warm">
      <img
        src={src}
        alt=""
        loading="lazy"
        className="h-16 w-auto object-contain"
        onError={() =>
          setSrc((current) =>
            current !== product.imageFallbackPath && product.imageFallbackPath ? product.imageFallbackPath : null,
          )
        }
      />
    </span>
  );
}

function InventoryRow({
  product,
  onNotice,
}: {
  product: Product;
  onNotice: (notice: AdminNotice) => void;
}) {
  const uid = useId();
  const [quantity, setQuantity] = useState('1');
  const [busy, setBusy] = useState(false);
  const level = getStockLevel(product);
  const meta = STOCK_LEVEL_META[level];

  const parsed = Number(quantity);
  const validQuantity = Number.isInteger(parsed) && parsed >= 1 && parsed <= MAX_MOVEMENT;

  const run = async (action: () => Promise<Product>, describe: (updated: Product) => string) => {
    setBusy(true);
    try {
      const updated = await action();
      onNotice({ kind: 'success', text: describe(updated) });
    } catch (error) {
      if (isRepositoryError(error, 'INSUFFICIENT_STOCK')) {
        onNotice({
          kind: 'error',
          text: `No puedes dejar ${product.name} en negativo: hay ${formatCount(product.stock, 'unidad', 'unidades')} y el ajuste supera esa cantidad.`,
        });
      } else {
        onNotice({
          kind: 'error',
          text: isRepositoryError(error) ? error.message : 'No pudimos actualizar el inventario.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const restock = (units: number) =>
    run(
      () => catalogRepository.restock(product.id, units),
      (updated) => `Repusiste ${units} unidades de ${product.name}. Stock actual: ${updated.stock}.`,
    );

  const adjustDown = (units: number) =>
    run(
      () => catalogRepository.adjustStock(product.id, -units),
      (updated) => `Descontaste ${units} unidades de ${product.name}. Stock actual: ${updated.stock}.`,
    );

  return (
    <li className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Producto */}
        <div className="flex min-w-0 items-center gap-4">
          <ProductThumbnail key={product.imagePath} product={product} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-bold text-primary">{product.name}</p>
              <StatusBadge label={meta.label} className={meta.className} />
              {!product.active && <StatusBadge label="Inactivo" className="bg-background text-muted ring-1 ring-line" />}
            </div>
            <p className="text-sm text-muted">
              {product.volumeMl} ml · {formatCop(product.priceCop)}
              {product.isEstimatedPrice && ' (estimado)'}
            </p>
            <p className="mt-1 text-sm text-ink">
              Stock:{' '}
              <strong className={`text-lg tabular-nums ${level === 'normal' ? 'text-primary' : 'text-accent'}`}>
                {product.stock}
              </strong>{' '}
              <span className="text-muted">· alerta en ≤ {product.minStockAlert}</span>
            </p>
          </div>
        </div>

        {/* Controles */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end lg:justify-end">
          <div className="flex gap-2" role="group" aria-label={`Reposición rápida de ${product.name}`}>
            {QUICK_RESTOCK.map((units) => (
              <button
                key={units}
                type="button"
                disabled={busy}
                onClick={() => void restock(units)}
                aria-label={`Reponer ${units} unidades de ${product.name}`}
                className="inline-flex h-10 min-w-14 items-center justify-center rounded-xl bg-primary px-3 text-sm font-bold text-white transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
              >
                +{units}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2">
            <div>
              <label htmlFor={`${uid}-qty`} className="block text-xs font-semibold text-muted">
                Cantidad
              </label>
              <input
                id={`${uid}-qty`}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_MOVEMENT}
                step={1}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                aria-invalid={validQuantity ? undefined : true}
                className="mt-1 h-10 w-20 rounded-xl border border-line bg-surface px-2 text-center text-sm font-bold tabular-nums text-primary shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 aria-[invalid=true]:border-accent"
              />
            </div>
            <button
              type="button"
              disabled={busy || !validQuantity}
              onClick={() => void restock(parsed)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-primary/20 bg-surface px-3 text-sm font-semibold text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reponer
            </button>
            <button
              type="button"
              disabled={busy || !validQuantity}
              onClick={() => void adjustDown(parsed)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-accent/30 bg-warm px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ajustar (-)
            </button>
          </div>
        </div>
      </div>
      {!validQuantity && (
        <p className="mt-2 text-xs font-semibold text-accent">Escribe una cantidad entera entre 1 y {MAX_MOVEMENT}.</p>
      )}
    </li>
  );
}
