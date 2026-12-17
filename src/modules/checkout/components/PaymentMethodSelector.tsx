import { useId } from 'react';
import { BRAND } from '../../../shared/constants/brand';
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from '../../../shared/types/domain';
import { formatCop } from '../../../shared/utils/format';

interface PaymentMethodSelectorProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  totalCop: number;
}

const DESCRIPTIONS: Record<PaymentMethod, string> = {
  Nequi: 'Transferencia desde la app',
  CodigoQR: 'Escanea con tu banco o Nequi',
  WhatsApp: 'Coordina el pago con un asesor',
};

const ICONS: Record<PaymentMethod, string[]> = {
  Nequi: ['M7 3h10v18H7z', 'M11 18h2'],
  CodigoQR: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h3v3h-3z', 'M17 17h3v3h-3z'],
  WhatsApp: ['M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7z', 'M9 9.5c.5 2.5 2.5 4.5 5 5'],
};

/** Formatea 573000000000 como "300 000 0000". */
function formatLocalPhone(international: string): string {
  const local = international.startsWith('57') ? international.slice(2) : international;
  return local.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
}

/** Selector de método de pago simulado con instrucciones por opción. */
export default function PaymentMethodSelector({ value, onChange, totalCop }: PaymentMethodSelectorProps) {
  const uid = useId();
  const demoNumber = formatLocalPhone(BRAND.whatsapp.number);

  return (
    <section aria-labelledby={`${uid}-title`} className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${uid}-title`} className="text-lg font-bold">
          Método de pago
        </h2>
        <span className="rounded-full bg-warm px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent ring-1 ring-accent/20">
          Simulación de pedido · Sin cobro real (MVP)
        </span>
      </div>

      <div role="radiogroup" aria-labelledby={`${uid}-title`} className="mt-4 grid gap-3 sm:grid-cols-3">
        {PAYMENT_METHODS.map((method) => {
          const selected = value === method;
          return (
            <label
              key={method}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl p-3.5 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent sm:flex-col sm:items-start ${
                selected ? 'bg-background ring-2 ring-primary' : 'ring-1 ring-line hover:ring-primary/40'
              }`}
            >
              <input
                type="radio"
                name={`${uid}-payment`}
                value={method}
                checked={selected}
                onChange={() => onChange(method)}
                className="sr-only"
              />
              <span
                className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  selected ? 'bg-primary text-white' : 'bg-background text-primary'
                }`}
                aria-hidden="true"
              >
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[method].map((d) => (
                    <path key={d} d={d} />
                  ))}
                </svg>
              </span>
              <span>
                <span className="block text-sm font-bold text-primary">{PAYMENT_METHOD_LABELS[method]}</span>
                <span className="block text-xs text-muted">{DESCRIPTIONS[method]}</span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-4 rounded-2xl bg-background p-4 text-sm leading-relaxed text-ink" aria-live="polite">
        {value === 'Nequi' && (
          <p>
            Al confirmar, envía <strong className="font-semibold">{formatCop(totalCop)}</strong> al Nequi{' '}
            <strong className="font-semibold tabular-nums">{demoNumber}</strong> (número de demostración) y
            comparte el comprobante por WhatsApp con tu código de pedido.
          </p>
        )}
        {value === 'CodigoQR' && (
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <DemoQrCode seed={`${totalCop}`} />
            <p>
              Escanea el código desde la app de tu banco o Nequi y paga{' '}
              <strong className="font-semibold">{formatCop(totalCop)}</strong>. Este QR es{' '}
              <strong className="font-semibold">decorativo de demostración</strong>: no procesa pagos.
            </p>
          </div>
        )}
        {value === 'WhatsApp' && (
          <p>
            Al confirmar, abre WhatsApp con tu pedido prellenado. Un asesor te indica cómo pagar{' '}
            <strong className="font-semibold">{formatCop(totalCop)}</strong> y coordina la entrega.
          </p>
        )}
        <p className="mt-2 text-xs text-muted">En esta simulación no se realiza ningún cobro.</p>
      </div>
    </section>
  );
}

const QR_SIZE = 21;

function isFinderModule(x: number, y: number): boolean | null {
  const corners = [
    [0, 0],
    [QR_SIZE - 7, 0],
    [0, QR_SIZE - 7],
  ];
  for (const [cx, cy] of corners) {
    const dx = x - cx;
    const dy = y - cy;
    if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
      if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return false; // separador blanco
      const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      return ring !== 2; // anillo exterior y centro oscuros
    }
  }
  return null;
}

/** QR decorativo (patrón pseudoaleatorio determinista). No es escaneable ni procesa pagos. */
function DemoQrCode({ seed }: { seed: string }) {
  let hash = 2166136261;
  for (const char of `sei-${seed}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const random = () => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507) ^ Math.imul(hash ^ (hash >>> 13), 3266489909);
    return ((hash >>> 0) % 1000) / 1000;
  };

  const modules: Array<[number, number]> = [];
  for (let y = 0; y < QR_SIZE; y += 1) {
    for (let x = 0; x < QR_SIZE; x += 1) {
      const finder = isFinderModule(x, y);
      if (finder ?? random() > 0.52) modules.push([x, y]);
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${QR_SIZE + 4} ${QR_SIZE + 4}`}
      className="size-36 shrink-0 rounded-xl bg-white p-1 ring-1 ring-line"
      role="img"
      aria-label="Código QR decorativo de demostración"
      shapeRendering="crispEdges"
    >
      {modules.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#142D4C" />
      ))}
      <rect x={QR_SIZE / 2 - 2.5} y={QR_SIZE / 2 - 2.5} width="5" height="5" rx="1" fill="#FFFFFF" />
      <rect x={QR_SIZE / 2 - 1.75} y={QR_SIZE / 2 - 1.75} width="3.5" height="3.5" rx="0.75" fill="#A32A2A" />
    </svg>
  );
}
