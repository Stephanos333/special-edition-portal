import { useId, useState } from 'react';
import { addToCart, getCartItems } from '../../../services';
import { BRAND } from '../../../shared/constants/brand';
import type { Product, ProductAccentTheme } from '../../../shared/types/domain';
import { formatCop } from '../../../shared/utils/format';

type AvailabilityTone = 'out' | 'low' | 'ok';

const AVAILABILITY_STYLES: Record<AvailabilityTone, { chip: string; dot: string }> = {
  out: { chip: 'bg-background text-muted', dot: 'bg-muted' },
  low: { chip: 'bg-warm text-accent ring-1 ring-accent/20', dot: 'bg-accent animate-pulse' },
  ok: { chip: 'bg-background text-primary', dot: 'bg-primary' },
};

/**
 * Acentos por marca de producto. La paleta base sigue siendo la de Special
 * Edition Imports; el tema solo tiñe detalles puntuales de la ficha.
 */
interface AccentStyle {
  imageArea: string;
  featuredBadge: string;
  servingBox: string;
  servingIcon: string;
  /** Marca de agua decorativa muy sutil detrás de la botella. */
  watermarkSrc?: string;
  /** Ícono decorativo para el bloque de servicio frío. */
  servingIconSrc?: string;
}

const DEFAULT_ACCENT: AccentStyle = {
  imageArea: 'bg-warm',
  featuredBadge: 'bg-primary text-white',
  servingBox: 'bg-warm ring-1 ring-accent/10',
  servingIcon: 'text-accent',
};

const ACCENT_STYLES: Record<ProductAccentTheme, AccentStyle> = {
  fireball: {
    imageArea: 'bg-linear-to-b from-warm to-fireball-gold/20',
    featuredBadge: 'bg-fireball-gold text-primary',
    servingBox: 'border-l-4 border-fireball-gold bg-warm ring-1 ring-fireball-gold/30',
    servingIcon: 'text-fireball-ember',
    watermarkSrc: '/images/fireball-dragon-mark.webp',
    servingIconSrc: '/images/fireball-ice.webp',
  },
};

function getAvailability(product: Product): { tone: AvailabilityTone; label: string } {
  const place = BRAND.location.neighborhood;
  if (product.stock <= 0) return { tone: 'out', label: 'Agotado temporalmente' };
  if (product.stock <= product.minStockAlert) {
    return {
      tone: 'low',
      label:
        product.stock === 1
          ? `Última unidad disponible en ${place}`
          : `Últimas ${product.stock} unidades disponibles en ${place}`,
    };
  }
  return { tone: 'ok', label: `Disponible hoy · ${product.stock} unidades en stock` };
}

/** Separa la primera oración (se destaca) del resto del texto. */
function splitFirstSentence(text: string): [string, string] {
  const trimmed = text.trim();
  const match = /^(.+?[.!?])\s+([\s\S]+)$/.exec(trimmed);
  return match ? [match[1], match[2]] : [trimmed, ''];
}

type ImageStage = 'primary' | 'fallback' | 'failed';

type Feedback =
  | { kind: 'added'; added: number; total: number }
  | { kind: 'limit' }
  | { kind: 'error' };

export interface ProductCardProps {
  product: Product;
  /** Unidades de este producto que ya están en el carrito. */
  cartQuantity: number;
}

export default function ProductCard({ product, cartQuantity }: ProductCardProps) {
  const uid = useId();
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [imageStage, setImageStage] = useState<ImageStage>('primary');
  const [servingImageFailed, setServingImageFailed] = useState(false);

  const accent = product.accentTheme ? ACCENT_STYLES[product.accentTheme] : DEFAULT_ACCENT;
  const remaining = Math.max(0, product.stock - cartQuantity);
  const canAdd = product.active && remaining > 0;
  // Cantidad efectiva siempre dentro de [1, stock restante].
  const selected = canAdd ? Math.min(Math.max(1, quantity), remaining) : 0;

  const availability = getAvailability(product);
  const availabilityStyle = AVAILABILITY_STYLES[availability.tone];
  const [servingHighlight, servingRest] = splitFirstSentence(product.servingTip);
  const imageAlt = `${product.name} ${product.volumeMl} ml`;
  const imageSrc = imageStage === 'fallback' ? product.imageFallbackPath : product.imagePath;
  const showServingImage = Boolean(product.servingImagePath) && !servingImageFailed;

  const handleImageError = () => {
    const canFallBack =
      imageStage === 'primary' &&
      Boolean(product.imageFallbackPath) &&
      product.imageFallbackPath !== product.imagePath;
    setImageStage(canFallBack ? 'fallback' : 'failed');
  };

  const handleAdd = () => {
    if (!canAdd) return;
    const before = getCartItems().find((item) => item.productId === product.id)?.quantity ?? 0;
    const after =
      addToCart(product.id, selected, product.stock).find((item) => item.productId === product.id)
        ?.quantity ?? 0;
    const added = after - before;

    if (added > 0) setFeedback({ kind: 'added', added, total: after });
    else setFeedback({ kind: before >= product.stock ? 'limit' : 'error' });
    setQuantity(1);
  };

  return (
    <article
      aria-labelledby={`${uid}-name`}
      className={[
        'h-full overflow-hidden rounded-3xl bg-surface shadow-card',
        product.featured
          ? 'ring-2 ring-accent/25 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'
          : 'flex flex-col ring-1 ring-line',
      ].join(' ')}
    >
      {/* Imagen */}
      <div
        className={`relative flex items-center justify-center px-6 pt-14 pb-16 sm:px-8 ${accent.imageArea}`}
      >
        {accent.watermarkSrc && (
          <img
            src={accent.watermarkSrc}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 m-auto w-4/5 max-w-xs select-none opacity-[0.07]"
          />
        )}

        {product.featured && (
          <span
            className={`absolute top-4 left-4 z-10 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${accent.featuredBadge}`}
          >
            Edición destacada
          </span>
        )}

        {imageStage === 'failed' || !imageSrc ? (
          <div
            role="img"
            aria-label={imageAlt}
            className="flex aspect-[4/5] w-full max-w-[15rem] flex-col items-center justify-center rounded-2xl bg-primary p-6 text-center text-white shadow-lg sm:max-w-[17rem]"
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-accent-soft">
              Special Edition
            </span>
            <span className="mt-3 text-xl font-extrabold leading-tight">{product.name}</span>
            <span className="mt-2 text-sm text-white/70">
              {product.volumeMl} ml · {product.abv} % ABV
            </span>
          </div>
        ) : (
          <img
            key={imageSrc}
            src={imageSrc}
            alt={imageAlt}
            loading="lazy"
            decoding="async"
            onError={handleImageError}
            className="relative h-72 w-auto max-w-full object-contain drop-shadow-xl sm:h-80 md:h-96"
          />
        )}

        <span className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-3 py-1.5 text-[11px] font-semibold text-primary shadow-sm ring-1 ring-line">
          <svg
            className="size-3.5 text-accent"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          100 % Original · Estampilla Antioquia
        </span>
      </div>

      {/* Detalle */}
      <div className="flex flex-1 flex-col p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">{product.subtitle}</p>
        <h3 id={`${uid}-name`} className="mt-1 text-2xl font-extrabold sm:text-3xl">
          {product.name}
        </h3>
        <p className="mt-1 text-sm font-medium text-muted">
          {product.volumeMl} ml · {product.abv} % ABV
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-3xl font-extrabold tabular-nums text-primary">
            {formatCop(product.priceCop)}
          </p>
          {product.isEstimatedPrice && (
            <span className="rounded-full bg-warm px-2.5 py-1 text-xs font-semibold text-accent ring-1 ring-accent/20">
              Precio estimado formalizado
            </span>
          )}
        </div>
        {product.isEstimatedPrice && (
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Calculado con los costos de una importación formal e impuestos; se confirma antes de
            pagar.{' '}
            <a
              href="/transparencia#preguntas"
              className="font-medium text-primary underline underline-offset-2 hover:text-accent"
            >
              Más información
            </a>
          </p>
        )}

        <p
          className={`mt-4 inline-flex items-center gap-2 self-start rounded-full px-3 py-1.5 text-sm font-semibold ${availabilityStyle.chip}`}
        >
          <span className={`size-2 shrink-0 rounded-full ${availabilityStyle.dot}`} aria-hidden="true" />
          {availability.label}
        </p>

        <div className="mt-5 space-y-3">
          <section aria-labelledby={`${uid}-flavor`} className="rounded-2xl bg-background p-4">
            <h4 id={`${uid}-flavor`} className="text-xs font-bold uppercase tracking-wider text-muted">
              Perfil de sabor
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">{product.flavorProfile}</p>
          </section>

          <section
            aria-labelledby={`${uid}-serving`}
            className={`flex items-center gap-4 rounded-2xl p-4 ${accent.servingBox}`}
          >
            <div className="min-w-0 flex-1">
              <h4
                id={`${uid}-serving`}
                className="text-xs font-bold uppercase tracking-wider text-muted"
              >
                Recomendación de servicio
              </h4>
              <p className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-accent">
                {accent.servingIconSrc ? (
                  <img
                    src={accent.servingIconSrc}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="-mt-0.5 size-6 shrink-0 object-contain"
                  />
                ) : (
                  <svg
                    className={`mt-0.5 size-4 shrink-0 ${accent.servingIcon}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" />
                  </svg>
                )}
                {servingHighlight}
              </p>
              {servingRest && <p className="mt-1 text-sm leading-relaxed text-ink">{servingRest}</p>}
            </div>
            {showServingImage && (
              <img
                src={product.servingImagePath}
                alt={`${product.name} bien frío, servido en shot con hielo`}
                loading="lazy"
                decoding="async"
                onError={() => setServingImageFailed(true)}
                className="w-24 shrink-0 object-contain drop-shadow-md sm:w-28"
              />
            )}
          </section>
        </div>

        <div className="mt-auto pt-6">
          <div className="border-t border-line pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div role="group" aria-labelledby={`${uid}-qty`} className="flex items-center gap-3">
                <span id={`${uid}-qty`} className="text-sm font-medium text-muted">
                  Cantidad
                </span>
                <div className="inline-flex items-center rounded-xl border border-line">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    disabled={!canAdd || selected <= 1}
                    onClick={() => setQuantity(selected - 1)}
                    className="inline-flex size-11 items-center justify-center rounded-l-xl text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M5 12h14" />
                    </svg>
                  </button>
                  <output aria-live="polite" className="w-10 text-center text-base font-bold tabular-nums text-primary">
                    {selected}
                  </output>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    disabled={!canAdd || selected >= remaining}
                    onClick={() => setQuantity(selected + 1)}
                    className="inline-flex size-11 items-center justify-center rounded-r-xl text-primary transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!canAdd}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-muted/50 disabled:shadow-none"
              >
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 7h12l-1 13H7L6 7Z" />
                  <path d="M9 7V6a3 3 0 0 1 6 0v1" />
                </svg>
                {product.stock <= 0 ? 'Agotado temporalmente' : 'Añadir al carrito'}
              </button>
            </div>

            {cartQuantity > 0 && (
              <p className="mt-2 text-xs text-muted">
                Tienes {cartQuantity} en tu carrito
                {remaining > 0
                  ? ` · puedes añadir hasta ${remaining} más.`
                  : ' · ya alcanzaste el stock disponible.'}
              </p>
            )}

            <div role="status" aria-live="polite">
              {feedback?.kind === 'added' && (
                <div className="mt-4 rounded-2xl bg-background p-4 ring-1 ring-line">
                  <p className="flex items-start gap-2 text-sm font-semibold text-primary">
                    <svg className="mt-0.5 size-4 shrink-0 text-accent" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                    </svg>
                    {`Añadiste ${feedback.added} ${feedback.added === 1 ? 'botella' : 'botellas'} al carrito. Total: ${feedback.total}.`}
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <a
                      href="/checkout"
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                    >
                      Ir al carrito
                    </a>
                    <button
                      type="button"
                      onClick={() => setFeedback(null)}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-primary/20 bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-background"
                    >
                      Seguir explorando
                    </button>
                  </div>
                </div>
              )}
              {feedback?.kind === 'limit' && (
                <p className="mt-4 rounded-xl bg-warm p-3 text-sm text-accent">
                  Ya tienes en tu carrito todas las unidades disponibles.
                </p>
              )}
              {feedback?.kind === 'error' && (
                <p className="mt-4 rounded-xl bg-warm p-3 text-sm text-accent">
                  No pudimos guardar tu carrito en este navegador. Revisa que el almacenamiento
                  local esté habilitado.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
