import { useEffect, useRef } from 'react';
import { BUTTON_NAVY, BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../shared/components/formStyles';
import { buildWhatsAppUrl, calculateLoyaltyPoints } from '../../../shared/constants/brand';
import { PAYMENT_METHOD_LABELS, type Order, type Product } from '../../../shared/types/domain';
import { formatCop, formatNumber } from '../../../shared/utils/format';

interface OrderConfirmationProps {
  order: Order;
  products: Product[];
}

function itemLabel(name: string, product: Product | undefined): string {
  return product ? `${name} ${product.volumeMl} ml` : name;
}

/** Mensaje prellenado para confirmar el pedido por WhatsApp. */
export function buildOrderWhatsAppMessage(order: Order, products: Product[]): string {
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines = order.items.map(
    (item) =>
      `• ${item.quantity} × ${itemLabel(item.productName, byId.get(item.productId))}: ${formatCop(item.lineTotalCop)}`,
  );
  return [
    `Hola, Special Edition Imports. Quiero confirmar mi pedido simulado ${order.code}:`,
    ...lines,
    `Subtotal: ${formatCop(order.subtotalCop)}`,
    `Domicilio: ${formatCop(order.deliveryFeeCop)}`,
    `Total: ${formatCop(order.totalCop)}`,
    `Barrio: ${order.neighborhood}`,
    `Dirección: ${order.address}`,
    `Medio de pago: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
    `Nombre: ${order.customerName}`,
  ].join('\n');
}

/** Pantalla de "Pedido simulado confirmado". */
export default function OrderConfirmation({ order, products }: OrderConfirmationProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const byId = new Map(products.map((product) => [product.id, product]));
  const missedPoints = order.checkoutMode === 'guest' ? calculateLoyaltyPoints(order.subtotalCop) : 0;

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <section aria-labelledby="pedido-confirmado" className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line">
        <div className="bg-primary px-6 py-8 text-center text-white sm:px-10">
          <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
            <svg className="size-7 text-accent-soft" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
            </svg>
          </span>
          <h2
            id="pedido-confirmado"
            ref={headingRef}
            tabIndex={-1}
            className="mt-4 text-2xl font-extrabold text-white outline-none sm:text-3xl"
          >
            Pedido simulado confirmado
          </h2>
          <p className="mt-2 text-sm text-white/75">Código de pedido</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-white">{order.code}</p>
          <p className="mt-3 text-xs text-white/60">Simulación de pedido · Sin cobro real (MVP)</p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Resumen</h3>
            <ul className="mt-3 divide-y divide-line text-sm">
              {order.items.map((item) => (
                <li key={item.productId} className="flex justify-between gap-4 py-2.5">
                  <span className="text-ink">
                    {item.quantity} × {itemLabel(item.productName, byId.get(item.productId))}
                  </span>
                  <span className="font-semibold tabular-nums text-primary">{formatCop(item.lineTotalCop)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums text-primary">{formatCop(order.subtotalCop)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Domicilio</dt>
                <dd className="tabular-nums text-primary">{formatCop(order.deliveryFeeCop)}</dd>
              </div>
              <div className="flex justify-between gap-4 pt-1">
                <dt className="font-bold text-primary">Total</dt>
                <dd className="text-lg font-extrabold tabular-nums text-primary">{formatCop(order.totalCop)}</dd>
              </div>
            </dl>
          </div>

          <dl className="grid gap-3 rounded-2xl bg-background p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Entrega</dt>
              <dd className="font-medium text-primary">
                {order.neighborhood} · {order.address}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Medio de pago</dt>
              <dd className="font-medium text-primary">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Estado</dt>
              <dd className="font-medium text-primary">{order.status}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Modalidad</dt>
              <dd className="font-medium text-primary">
                {order.checkoutMode === 'registered' ? 'Cuenta registrada' : 'Invitado'}
              </dd>
            </div>
          </dl>

          {order.pointsEarned > 0 ? (
            <p className="rounded-2xl bg-warm p-4 text-sm text-primary ring-1 ring-accent/15">
              <strong className="font-bold text-accent">+{formatNumber(order.pointsEarned)} puntos</strong>{' '}
              acreditados a tu cuenta. Míralos en{' '}
              <a href="/mi-cuenta" className="font-semibold underline underline-offset-2">
                Mi cuenta
              </a>
              .
            </p>
          ) : (
            missedPoints > 0 && (
              <p className="rounded-2xl bg-background p-4 text-sm text-muted">
                Compraste como invitado. Con una cuenta habrías sumado{' '}
                <strong className="font-semibold text-primary">{formatNumber(missedPoints)} puntos</strong>.
              </p>
            )
          )}

          <p className="flex items-start gap-2 text-sm text-muted">
            <svg className="mt-0.5 size-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>
            <span>
              El inventario ya se descontó automáticamente y se refleja en el panel{' '}
              <a href="/admin" className="font-semibold text-primary underline underline-offset-2">
                /admin
              </a>
              .
            </span>
          </p>

          <div className="flex flex-col gap-3">
            <a
              href={buildWhatsAppUrl(buildOrderWhatsAppMessage(order, products))}
              target="_blank"
              rel="noopener noreferrer"
              className={BUTTON_PRIMARY}
            >
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7z" />
                <path d="M9 9.5c.5 2.5 2.5 4.5 5 5" />
              </svg>
              Enviar pedido por WhatsApp
            </a>
            <div className="grid gap-3 sm:grid-cols-2">
              <a href="/mi-cuenta" className={BUTTON_NAVY}>
                Ir a Mi cuenta
              </a>
              <a href="/#catalogo" className={BUTTON_SECONDARY}>
                Seguir comprando
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
