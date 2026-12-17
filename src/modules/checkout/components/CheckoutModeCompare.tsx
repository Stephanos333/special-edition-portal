import { useId } from 'react';
import { userRepository } from '../../../services';
import { BUTTON_SECONDARY } from '../../../shared/components/formStyles';
import { calculateLoyaltyPoints } from '../../../shared/constants/brand';
import type { CheckoutMode, UserProfile } from '../../../shared/types/domain';
import { formatNumber } from '../../../shared/utils/format';
import AccountAccessForm, {
  type AccountPrefill,
} from '../../loyalty/components/AccountAccessForm';

interface CheckoutModeCompareProps {
  mode: CheckoutMode;
  onModeChange: (mode: CheckoutMode) => void;
  /** Subtotal actual del carrito, para calcular los puntos en vivo. */
  subtotalCop: number;
  currentUser: UserProfile | null;
  userLoaded: boolean;
  /** Datos ya escritos en el formulario, para no pedirlos dos veces al crear la cuenta. */
  prefill: AccountPrefill;
  onAuthenticated: (user: UserProfile) => void;
}

interface ModeOption {
  value: CheckoutMode;
  title: string;
  tag: string;
  benefits: string[];
}

function CheckIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={`size-4 shrink-0 ${className}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/** Comparador visual Invitado vs. Cuenta registrada, con acceso a cuenta en el mismo flujo. */
export default function CheckoutModeCompare({
  mode,
  onModeChange,
  subtotalCop,
  currentUser,
  userLoaded,
  prefill,
  onAuthenticated,
}: CheckoutModeCompareProps) {
  const uid = useId();
  const points = calculateLoyaltyPoints(subtotalCop);

  const options: ModeOption[] = [
    {
      value: 'guest',
      title: 'Compra rápida como invitado',
      tag: 'Sin crear cuenta',
      benefits: [
        'Listo en menos de 2 minutos',
        'Ideal para probar sin fricción',
        'No acumula puntos (0 pts)',
      ],
    },
    {
      value: 'registered',
      title: 'Cuenta registrada',
      tag: `+${formatNumber(points)} pts con este pedido`,
      benefits: [
        'Seguimiento de pedidos en Mi cuenta',
        `Sumas ${formatNumber(points)} puntos con el subtotal actual`,
        'Promociones y ediciones futuras (Preview)',
      ],
    },
  ];

  return (
    <section aria-labelledby={`${uid}-title`} className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
      <h2 id={`${uid}-title`} className="text-lg font-bold">
        ¿Cómo quieres comprar?
      </h2>
      <p className="mt-1 text-sm text-muted">La cuenta es opcional. Puedes cambiar de opción cuando quieras.</p>

      <div role="radiogroup" aria-labelledby={`${uid}-title`} className="mt-4 grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const selected = mode === option.value;
          return (
            <label
              key={option.value}
              className={`relative flex cursor-pointer flex-col rounded-2xl p-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                selected
                  ? 'bg-background ring-2 ring-primary'
                  : 'bg-surface ring-1 ring-line hover:ring-primary/40'
              }`}
            >
              <input
                type="radio"
                name={`${uid}-mode`}
                value={option.value}
                checked={selected}
                onChange={() => onModeChange(option.value)}
                className="sr-only"
              />
              <span className="flex items-start justify-between gap-3">
                <span className="text-base font-bold text-primary">{option.title}</span>
                <span
                  className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    selected ? 'border-primary bg-primary' : 'border-line'
                  }`}
                  aria-hidden="true"
                >
                  {selected && <span className="size-2 rounded-full bg-white" />}
                </span>
              </span>
              <span
                className={`mt-2 self-start rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  option.value === 'registered' ? 'bg-warm text-accent' : 'bg-background text-muted'
                }`}
              >
                {option.tag}
              </span>
              <span className="mt-3 space-y-1.5 text-sm text-ink">
                {option.benefits.map((benefit) => (
                  <span key={benefit} className="flex items-start gap-2">
                    <CheckIcon className={option.value === 'registered' ? 'mt-0.5 text-accent' : 'mt-0.5 text-muted'} />
                    {benefit}
                  </span>
                ))}
              </span>
            </label>
          );
        })}
      </div>

      {mode === 'registered' && userLoaded && (
        <div className="mt-5 border-t border-line pt-5">
          {currentUser ? (
            <ActiveProfile user={currentUser} points={points} />
          ) : (
            <div>
              <p className="mb-4 text-sm text-ink">
                Crea tu cuenta simulada o inicia sesión. <strong className="font-semibold">Tu carrito se mantiene.</strong>
              </p>
              <AccountAccessForm prefill={prefill} onAuthenticated={onAuthenticated} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ActiveProfile({ user, points }: { user: UserProfile; points: number }) {
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white" aria-hidden="true">
          {initials || 'SE'}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-primary">Comprando como {user.name}</p>
          <p className="truncate text-xs text-muted">
            {user.email} · {user.neighborhood}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-accent">
            Saldo: {formatNumber(user.points)} pts · +{formatNumber(points)} pts con este pedido
          </p>
        </div>
      </div>
      <button type="button" onClick={() => void userRepository.signOut()} className={BUTTON_SECONDARY}>
        Usar otra cuenta
      </button>
    </div>
  );
}
