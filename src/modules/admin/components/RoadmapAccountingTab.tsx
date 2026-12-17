import { BRAND } from '../../../shared/constants/brand';
import type { Order, Product } from '../../../shared/types/domain';
import { formatCop, formatNumber } from '../../../shared/utils/format';
import { RoadmapBadge } from './AdminControls';

interface RoadmapAccountingTabProps {
  orders: Order[];
  products: Product[];
}

interface CostItem {
  title: string;
  description: string;
  inputs: string[];
  icon: string[];
}

/** Rubros de la estructura de costos en Antioquia (Entregable 4). */
const COST_STRUCTURE: readonly CostItem[] = [
  {
    title: 'Adquisición de inventario',
    description: 'Costo por botella pagado al importador autorizado, soportado con factura de compra.',
    inputs: ['Costo unitario de compra', 'Lote y proveedor', 'Condiciones de pago'],
    icon: ['M3 8l9-5 9 5-9 5z', 'M3 8v8l9 5 9-5V8', 'M12 13v8'],
  },
  {
    title: 'Flete consolidado y nacionalización',
    description: 'Transporte consolidado hasta Medellín y costos de nacionalización prorrateados por botella.',
    inputs: ['Flete por envío', 'Costos de nacionalización', 'Unidades por envío'],
    icon: ['M3 7h11v9H3z', 'M14 10h4l3 3v3h-7', 'M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', 'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
  },
  {
    title: 'Impuesto al consumo en Antioquia + IVA + estampillado',
    description: 'Componentes tributarios por botella ante Rentas Departamentales de Antioquia y la DIAN.',
    inputs: ['Impuesto al consumo departamental', 'IVA', 'Estampillado departamental'],
    icon: ['M10 4a2 2 0 1 1 4 0v4l1 3h4v4H5v-4h4l1-3z', 'M5 19h14'],
  },
  {
    title: 'Última milla y margen neto',
    description: `Domicilio en ${BRAND.location.neighborhood} y Medellín, y margen neto estimado por botella y por lote.`,
    inputs: ['Costo de domicilio', 'Precio de venta B2C / B2B', 'Margen neto por botella y lote'],
    icon: ['M4 19h16', 'M6 16l4-5 3 3 5-7', 'M15 7h3v3'],
  },
];

/** Pestaña roadmap: contabilidad y costeo unitario (estructura, sin cifras definitivas). */
export default function RoadmapAccountingTab({ orders, products }: RoadmapAccountingTabProps) {
  const unitsSold = orders.reduce(
    (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );
  const merchandiseCop = orders.reduce((sum, order) => sum + order.subtotalCop, 0);
  const referenceProduct = products.find((product) => product.featured) ?? products[0];

  const facts = [
    { label: 'Unidades vendidas (demo)', value: formatNumber(unitsSold) },
    { label: 'Venta de mercancía (demo)', value: formatCop(merchandiseCop) },
    {
      label: 'Precio de venta de referencia',
      value: referenceProduct ? formatCop(referenceProduct.priceCop) : '—',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-7" aria-labelledby="contabilidad-titulo">
        <RoadmapBadge />
        <h2 id="contabilidad-titulo" className="mt-3 text-xl font-bold sm:text-2xl">
          Contabilidad y costeo unitario
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink">
          Estructura de costos por botella en Antioquia, lista para conectarse en la Fase 2 con la
          contabilidad y la facturación electrónica. Así se calculará el margen real de cada venta y
          de cada lote B2B.
        </p>

        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="rounded-2xl bg-background p-4">
              <dt className="text-xs text-muted">{fact.label}</dt>
              <dd className="mt-1 text-lg font-extrabold tabular-nums text-primary">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2">
        {COST_STRUCTURE.map((item, index) => (
          <li key={item.title} className="flex flex-col rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-warm text-accent ring-1 ring-accent/15">
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {item.icon.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </svg>
              </span>
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Rubro {index + 1}</p>
            </div>
            <h3 className="mt-3 text-base font-bold">{item.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p>
            <ul className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
              {item.inputs.map((input) => (
                <li key={input} className="flex items-center justify-between gap-3">
                  <span className="text-ink">{input}</span>
                  <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold text-muted">
                    Por conectar
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <p className="flex items-start gap-2 rounded-2xl bg-warm p-4 text-sm leading-relaxed text-primary ring-1 ring-accent/15">
        <svg className="mt-0.5 size-4 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
        <span>
          <strong className="font-semibold">Estas no son cifras contables definitivas.</strong> La pestaña muestra la
          estructura de rubros lista para conectar en la Fase 2. Los valores de la demo salen de los
          pedidos simulados de este navegador.
        </span>
      </p>
    </div>
  );
}
