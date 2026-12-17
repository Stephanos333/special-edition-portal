import type { Order } from '../../../shared/types/domain';
import { formatCop, formatDateTime } from '../../../shared/utils/format';
import { EmptyState, RoadmapBadge } from './AdminControls';

interface RoadmapDianTabProps {
  orders: Order[];
}

const FLOW = [
  { title: 'Pedido confirmado', description: 'Venta B2C (checkout) o B2B (aliado) con datos del comprador.' },
  { title: 'Envío vía API', description: 'El pedido se transmite al proveedor tecnológico autorizado por la DIAN.' },
  { title: 'Validación DIAN', description: 'La DIAN valida el documento y se asigna el CUFE.' },
  { title: 'Entrega al cliente', description: 'XML y PDF de la factura por correo o WhatsApp.' },
];

const DOCUMENTS = [
  { label: 'XML', description: 'Documento electrónico en el estándar exigido por la DIAN.' },
  { label: 'PDF', description: 'Representación gráfica de la factura para el cliente.' },
  { label: 'CUFE', description: 'Código Único de Factura Electrónica para su verificación.' },
];

const PENDING_LABEL = 'Pendiente de integración DIAN';

function EmitButton({ code }: { code: string }) {
  return (
    <button
      type="button"
      disabled
      aria-label={`Emitir factura de ${code} (disponible en la Fase 2)`}
      className="inline-flex h-9 cursor-not-allowed items-center justify-center rounded-xl bg-background px-3 text-xs font-semibold text-muted ring-1 ring-line"
    >
      Emitir factura (Fase 2)
    </button>
  );
}

/** Pestaña roadmap: facturación electrónica DIAN (vista previa, sin emisión real). */
export default function RoadmapDianTab({ orders }: RoadmapDianTabProps) {
  const preview = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-7" aria-labelledby="dian-titulo">
        <RoadmapBadge />
        <h2 id="dian-titulo" className="mt-3 text-xl font-bold sm:text-2xl">
          Facturación electrónica (DIAN)
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink">
          En la Fase 2, cada venta B2C y B2B emitirá su factura electrónica de forma automática,
          mediante una integración vía API con un proveedor tecnológico autorizado por la DIAN.
        </p>

        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {DOCUMENTS.map((document) => (
            <li key={document.label} className="rounded-2xl bg-background p-4">
              <p className="font-mono text-base font-bold text-primary">{document.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{document.description}</p>
            </li>
          ))}
        </ul>

        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FLOW.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-white" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-bold text-primary">{step.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="dian-preview">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="dian-preview" className="text-lg font-bold">
            Vista previa con los últimos pedidos
          </h3>
          <p className="text-xs text-muted">Demostración: no se emiten documentos reales.</p>
        </div>

        {preview.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="Sin pedidos para facturar" description="Cuando confirmes pedidos en /checkout aparecerán aquí." />
          </div>
        ) : (
          <>
            <ul className="mt-3 space-y-3 md:hidden">
              {preview.map((order) => (
                <li key={order.id} className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono font-bold text-primary">{order.code}</p>
                      <p className="text-xs text-muted">{order.customerName}</p>
                    </div>
                    <p className="font-bold tabular-nums text-primary">{formatCop(order.totalCop)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-warm px-2.5 py-0.5 text-xs font-semibold text-accent ring-1 ring-accent/20">
                      {PENDING_LABEL}
                    </span>
                    <EmitButton code={order.code} />
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-3 hidden overflow-x-auto rounded-2xl bg-surface shadow-card ring-1 ring-line md:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Vista previa de facturación de los últimos pedidos</caption>
                <thead className="border-b border-line bg-background text-xs font-bold uppercase tracking-wider text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Pedido</th>
                    <th scope="col" className="px-4 py-3">Cliente</th>
                    <th scope="col" className="px-4 py-3 text-right">Total</th>
                    <th scope="col" className="px-4 py-3">Estado factura</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Acción</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {preview.map((order) => (
                    <tr key={order.id}>
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-primary">{order.code}</p>
                        <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3 text-ink">{order.customerName}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-primary">{formatCop(order.totalCop)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-warm px-2.5 py-0.5 text-xs font-semibold text-accent ring-1 ring-accent/20">
                          {PENDING_LABEL}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <EmitButton code={order.code} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
