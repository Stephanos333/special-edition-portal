import { useId, useState, type SubmitEvent } from 'react';
import { orderRepository } from '../../../services';
import { TextField } from '../../../shared/components/FormFields';
import { BUTTON_SECONDARY } from '../../../shared/components/formStyles';
import type { Order } from '../../../shared/types/domain';
import { formatCop, formatDateTime } from '../../../shared/utils/format';
import OrderStatusTracker from './OrderStatusTracker';

const CODE_PATTERN = /^SEI-\d{4,}$/;

type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; order: Order }
  | { status: 'not-found'; code: string }
  | { status: 'error' };

/**
 * Consulta de estado por código, sin cuenta. Por privacidad solo muestra
 * estado, fecha, productos y total (nunca nombre, teléfono ni dirección).
 */
export default function OrderLookupCard() {
  const uid = useId();
  const [code, setCode] = useState('');
  const [inputError, setInputError] = useState<string | undefined>();
  const [state, setState] = useState<LookupState>({ status: 'idle' });

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!CODE_PATTERN.test(normalized)) {
      setInputError('Escribe el código completo, ej. SEI-0001.');
      return;
    }
    setInputError(undefined);
    setState({ status: 'loading' });
    try {
      const order = await orderRepository.getOrderByCode(normalized);
      setState(order ? { status: 'found', order } : { status: 'not-found', code: normalized });
    } catch {
      setState({ status: 'error' });
    }
  };

  return (
    <section aria-labelledby={`${uid}-title`} className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
      <h2 id={`${uid}-title`} className="text-lg font-bold">
        Consulta rápida por código de pedido
      </h2>
      <p className="mt-1 text-sm text-muted">Revisa el estado de un pedido sin iniciar sesión.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
        <TextField
          id={`${uid}-code`}
          label="Código de pedido"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="SEI-0001"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={inputError}
          className="flex-1"
        />
        <button type="submit" disabled={state.status === 'loading'} className={`${BUTTON_SECONDARY} sm:mt-7`}>
          {state.status === 'loading' ? 'Consultando…' : 'Consultar'}
        </button>
      </form>

      <div aria-live="polite" className="mt-4">
        {state.status === 'found' && (
          <div className="rounded-2xl bg-background p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-base font-bold text-primary">{state.order.code}</p>
              <p className="text-xs text-muted">{formatDateTime(state.order.createdAt)}</p>
            </div>
            <ul className="mt-2 text-sm text-ink">
              {state.order.items.map((item) => (
                <li key={item.productId}>
                  {item.quantity} × {item.productName}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-sm font-semibold text-primary">Total: {formatCop(state.order.totalCop)}</p>
            <div className="mt-4">
              <OrderStatusTracker status={state.order.status} />
            </div>
          </div>
        )}
        {state.status === 'not-found' && (
          <p className="rounded-xl bg-warm p-3 text-sm text-accent">
            No encontramos el pedido {state.code}. Revisa el código que recibiste al confirmar.
          </p>
        )}
        {state.status === 'error' && (
          <p className="rounded-xl bg-warm p-3 text-sm text-accent">
            No pudimos consultar el pedido en este navegador. Intenta de nuevo.
          </p>
        )}
      </div>
    </section>
  );
}
