import { useState } from 'react';
import { isRepositoryError, orderRepository } from '../../../services';
import { buildWhatsAppUrl } from '../../../shared/constants/brand';
import {
  ORDER_STATUSES,
  PAYMENT_METHOD_LABELS,
  type Order,
  type OrderStatus,
} from '../../../shared/types/domain';
import { formatCop, formatDateTime } from '../../../shared/utils/format';
import { ORDER_STATUS_STYLES, countBy } from '../utils/adminStatus';
import {
  EmptyState,
  NoticeBar,
  StatusBadge,
  StatusFilter,
  StatusSelect,
  WhatsAppLink,
  type AdminNotice,
} from './AdminControls';

interface OrdersTabProps {
  orders: Order[];
}

const MODE_LABELS = { guest: 'Invitado', registered: 'Registrado' } as const;

function itemsSummary(order: Order): string {
  return order.items.map((item) => `${item.quantity} × ${item.productName}`).join(', ');
}

function customerWhatsAppUrl(order: Order): string {
  return buildWhatsAppUrl(
    `Hola ${order.customerName}, te escribimos de Special Edition Imports sobre tu pedido ${order.code} (${formatCop(order.totalCop)}). Estado actual: ${order.status}.`,
    order.customerPhone,
  );
}

/** Pestaña "Pedidos": filtro por estado, listado y cambio de estado. */
export default function OrdersTab({ orders }: OrdersTabProps) {
  const [filter, setFilter] = useState<OrderStatus | 'Todos'>('Todos');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const visible = filter === 'Todos' ? orders : orders.filter((order) => order.status === filter);
  const counts = countBy(orders, (order) => order.status);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === order.status) return;
    setUpdatingId(order.id);
    try {
      await orderRepository.updateOrderStatus(order.id, nextStatus);
      setNotice({ kind: 'success', text: `${order.code} pasó a «${nextStatus}».` });
    } catch (error) {
      setNotice({
        kind: 'error',
        text: isRepositoryError(error) ? error.message : `No pudimos actualizar ${order.code}.`,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const statusSelect = (order: Order, className?: string) => (
    <StatusSelect
      value={order.status}
      statuses={ORDER_STATUSES}
      onChange={(next) => void handleStatusChange(order, next)}
      ariaLabel={`Estado del pedido ${order.code}`}
      disabled={updatingId === order.id}
      className={className}
    />
  );

  return (
    <div className="space-y-4">
      <StatusFilter
        label="Filtrar pedidos por estado"
        statuses={ORDER_STATUSES}
        value={filter}
        onChange={setFilter}
        counts={counts}
        total={orders.length}
      />
      <NoticeBar notice={notice} onDismiss={() => setNotice(null)} />

      {visible.length === 0 ? (
        <EmptyState
          title={filter === 'Todos' ? 'Aún no hay pedidos' : `No hay pedidos en «${filter}»`}
          description={
            filter === 'Todos'
              ? 'Los pedidos confirmados en /checkout aparecerán aquí al instante.'
              : 'Prueba con otro estado o vuelve a «Todos».'
          }
        />
      ) : (
        <>
          {/* Móvil y tableta: tarjetas */}
          <ul className="space-y-3 lg:hidden">
            {visible.map((order) => (
              <li key={order.id} className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-base font-bold text-primary">{order.code}</p>
                    <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <StatusBadge label={order.status} className={ORDER_STATUS_STYLES[order.status]} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div className="col-span-2">
                    <dt className="text-xs text-muted">Cliente</dt>
                    <dd className="font-semibold text-primary">
                      {order.customerName} · {order.customerPhone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Barrio</dt>
                    <dd className="text-ink">{order.neighborhood}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Modalidad · pago</dt>
                    <dd className="text-ink">
                      {MODE_LABELS[order.checkoutMode]} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-muted">Productos</dt>
                    <dd className="text-ink">{itemsSummary(order)}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <p className="text-lg font-extrabold tabular-nums text-primary">{formatCop(order.totalCop)}</p>
                  <div className="flex items-center gap-2">
                    {statusSelect(order)}
                    <WhatsAppLink href={customerWhatsAppUrl(order)} label={`Contactar por WhatsApp sobre ${order.code}`} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio: tabla */}
          <div className="hidden overflow-x-auto rounded-2xl bg-surface shadow-card ring-1 ring-line lg:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Pedidos ({visible.length})</caption>
              <thead className="border-b border-line bg-background text-xs font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Pedido</th>
                  <th scope="col" className="px-4 py-3">Cliente</th>
                  <th scope="col" className="px-4 py-3">Modalidad · pago</th>
                  <th scope="col" className="px-4 py-3">Productos</th>
                  <th scope="col" className="px-4 py-3 text-right">Total</th>
                  <th scope="col" className="px-4 py-3">Estado</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Contacto</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((order) => (
                  <tr key={order.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-primary">{order.code}</p>
                      <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-primary">{order.customerName}</p>
                      <p className="text-xs text-muted">
                        {order.customerPhone} · {order.neighborhood}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink">
                      <p>{MODE_LABELS[order.checkoutMode]}</p>
                      <p className="text-xs text-muted">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
                    </td>
                    <td className="max-w-56 px-4 py-3 text-ink">{itemsSummary(order)}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-primary">
                      {formatCop(order.totalCop)}
                    </td>
                    <td className="px-4 py-3">{statusSelect(order, 'w-36')}</td>
                    <td className="px-4 py-3">
                      <WhatsAppLink href={customerWhatsAppUrl(order)} label={`Contactar por WhatsApp sobre ${order.code}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
