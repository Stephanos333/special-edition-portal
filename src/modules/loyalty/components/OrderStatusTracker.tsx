import { ORDER_STATUSES, type OrderStatus } from '../../../shared/types/domain';
import { ORDER_STATUS_DESCRIPTIONS } from '../data/loyaltyContent';

interface OrderStatusTrackerProps {
  status: OrderStatus;
}

/** Indicador de avance Pendiente → Confirmado → Pagado → Entregado. */
export default function OrderStatusTracker({ status }: OrderStatusTrackerProps) {
  const currentIndex = ORDER_STATUSES.indexOf(status);

  return (
    <div>
      <p className="sr-only">
        Estado actual: {status}. {ORDER_STATUS_DESCRIPTIONS[status]}
      </p>
      <ol className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {ORDER_STATUSES.map((step, index) => {
          const reached = index <= currentIndex;
          const isCurrent = index === currentIndex;
          return (
            <li key={step} className="min-w-0">
              <span
                className={`block h-1.5 rounded-full ${reached ? 'bg-primary' : 'bg-line'} ${
                  isCurrent ? 'ring-2 ring-primary/20' : ''
                }`}
              />
              <span
                className={`mt-1.5 block truncate text-[11px] sm:text-xs ${
                  isCurrent ? 'font-bold text-primary' : reached ? 'text-primary/80' : 'text-muted'
                }`}
              >
                {step}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-muted" aria-hidden="true">
        {ORDER_STATUS_DESCRIPTIONS[status]}
      </p>
    </div>
  );
}
