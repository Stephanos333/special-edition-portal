import type { B2BLead, Order, Product } from '../../../shared/types/domain';
import { formatCop, formatCount, formatNumber } from '../../../shared/utils/format';
import { needsRestock } from '../utils/adminStatus';

interface AdminKpiStripProps {
  orders: Order[];
  products: Product[];
  leads: B2BLead[];
}

interface Kpi {
  label: string;
  value: string;
  detail: string;
  alert?: boolean;
}

/** Indicadores superiores calculados en vivo. */
export default function AdminKpiStrip({ orders, products, leads }: AdminKpiStripProps) {
  const pendingOrders = orders.filter((order) => order.status === 'Pendiente').length;
  const salesCop = orders.reduce((sum, order) => sum + order.totalCop, 0);
  const activeProducts = products.filter((product) => product.active);
  const stockUnits = activeProducts.reduce((sum, product) => sum + product.stock, 0);
  const lowStock = products.filter(needsRestock);
  const newLeads = leads.filter((lead) => lead.status === 'Nuevo').length;

  const kpis: Kpi[] = [
    {
      label: 'Pedidos totales',
      value: formatNumber(orders.length),
      detail: pendingOrders === 1 ? '1 pendiente' : `${formatNumber(pendingOrders)} pendientes`,
    },
    {
      label: 'Ventas simuladas',
      value: formatCop(salesCop),
      detail: 'Suma del total de todos los pedidos',
    },
    {
      label: 'Stock disponible',
      value: formatCount(stockUnits, 'unidad', 'unidades'),
      detail:
        lowStock.length > 0
          ? `Alerta: ${lowStock.map((product) => product.name).join(', ')} en stock bajo`
          : `${formatCount(activeProducts.length, 'producto activo', 'productos activos')} · sin alertas`,
      alert: lowStock.length > 0,
    },
    {
      label: 'Solicitudes B2B',
      value: formatNumber(leads.length),
      detail: newLeads === 1 ? '1 nueva' : `${formatNumber(newLeads)} nuevas`,
    },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Indicadores del negocio">
      {kpis.map((kpi) => (
        <li
          key={kpi.label}
          className={`rounded-2xl p-4 shadow-card sm:p-5 ${
            kpi.alert ? 'bg-warm ring-2 ring-accent/40' : 'bg-surface ring-1 ring-line'
          }`}
        >
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
            {kpi.alert && <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />}
            {kpi.label}
          </p>
          <p
            className={`mt-2 text-xl font-extrabold tabular-nums sm:text-2xl ${
              kpi.alert ? 'text-accent' : 'text-primary'
            }`}
          >
            {kpi.value}
          </p>
          <p className={`mt-1 text-xs leading-snug ${kpi.alert ? 'font-semibold text-accent' : 'text-muted'}`}>
            {kpi.detail}
          </p>
        </li>
      ))}
    </ul>
  );
}
