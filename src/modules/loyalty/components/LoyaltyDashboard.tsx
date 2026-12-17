import { useEffect, useState } from 'react';
import {
  STORAGE_KEYS,
  onStorageUpdated,
  orderRepository,
  userRepository,
} from '../../../services';
import { BUTTON_PRIMARY } from '../../../shared/components/formStyles';
import { PAYMENT_METHOD_LABELS, type Order, type UserProfile } from '../../../shared/types/domain';
import { formatCop, formatDate, formatDateTime, formatNumber } from '../../../shared/utils/format';
import {
  ACCOUNT_BENEFITS,
  LOYALTY_REWARDS,
  PREVIEW_LABEL,
  getRewardProgress,
} from '../data/loyaltyContent';
import AccountAccessForm from './AccountAccessForm';
import OrderLookupCard from './OrderLookupCard';
import OrderStatusTracker from './OrderStatusTracker';

type SessionState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'signed-in'; user: UserProfile; orders: Order[] };

const SYNC_KEYS = new Set<string>([STORAGE_KEYS.users, STORAGE_KEYS.currentUserId, STORAGE_KEYS.orders]);

/** Isla principal de /mi-cuenta. Se actualiza en vivo con cambios de puntos o de estado de pedidos. */
export default function LoyaltyDashboard() {
  const [session, setSession] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const user = await userRepository.getCurrentUser();
        if (!user) {
          if (active) setSession({ status: 'guest' });
          return;
        }
        const orders = (await orderRepository.listOrders()).filter(
          (order) => order.customerEmail?.toLowerCase() === user.email.toLowerCase(),
        );
        if (active) setSession({ status: 'signed-in', user, orders });
      } catch {
        if (active) setSession({ status: 'guest' });
      }
    };

    void load();
    const unsubscribe = onStorageUpdated(({ key }) => {
      if (SYNC_KEYS.has(key)) void load();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (session.status === 'loading') {
    return (
      <div className="grid animate-pulse gap-6 lg:grid-cols-2" aria-busy="true">
        <span className="sr-only" role="status">
          Cargando tu cuenta…
        </span>
        <div className="h-80 rounded-3xl bg-surface shadow-card" />
        <div className="h-80 rounded-3xl bg-surface shadow-card" />
      </div>
    );
  }

  return session.status === 'guest' ? (
    <SignedOutView />
  ) : (
    <SignedInView user={session.user} orders={session.orders} />
  );
}

/* ------------------------------------------------------------------ */
/* Sin sesión                                                          */
/* ------------------------------------------------------------------ */

function SignedOutView() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">
        <section aria-labelledby="valor-cuenta" className="rounded-3xl bg-primary p-6 text-white sm:p-7">
          <p className="text-xs font-bold uppercase tracking-wider text-accent-soft">Registro opcional</p>
          <h2 id="valor-cuenta" className="mt-2 text-2xl font-extrabold text-white">
            Tu cuenta suma, pero nunca es obligatoria
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/80">
            Puedes comprar como invitado cuando quieras. Con una cuenta, además, sigues tus pedidos y
            acumulas puntos.
          </p>
          <ul className="mt-5 space-y-3">
            {ACCOUNT_BENEFITS.map((benefit) => (
              <li key={benefit.title} className="flex items-start gap-3">
                <svg className="mt-0.5 size-5 shrink-0 text-accent-soft" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                </svg>
                <span>
                  <span className="block text-sm font-semibold text-white">
                    {benefit.title}
                    {benefit.status === 'preview' && (
                      <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-soft">
                        {PREVIEW_LABEL}
                      </span>
                    )}
                  </span>
                  <span className="block text-sm text-white/75">{benefit.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <OrderLookupCard />
      </div>

      <section aria-labelledby="acceso-cuenta" className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-7">
        <h2 id="acceso-cuenta" className="text-xl font-bold">
          Accede a tu cuenta
        </h2>
        <p className="mt-1 mb-5 text-sm text-muted">Crea tu cuenta simulada en segundos o entra con tu correo.</p>
        <AccountAccessForm />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Con sesión                                                          */
/* ------------------------------------------------------------------ */

function SignedInView({ user, orders }: { user: UserProfile; orders: Order[] }) {
  const firstName = user.name.split(/\s+/)[0] ?? user.name;
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="perfil"
        className="flex flex-col gap-5 rounded-3xl bg-primary p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7"
      >
        <div className="flex items-center gap-4">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg font-bold text-white ring-1 ring-white/20" aria-hidden="true">
            {initials || 'SE'}
          </span>
          <div className="min-w-0">
            <h2 id="perfil" className="text-2xl font-extrabold text-white">
              Hola, {firstName}
            </h2>
            <p className="truncate text-sm text-white/75">
              {user.email} · {user.phone}
            </p>
            <p className="text-sm text-white/75">
              {user.neighborhood} · Miembro desde {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void userRepository.signOut()}
          className="inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10"
        >
          Cerrar sesión
        </button>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-6">
          <PointsCard points={user.points} />
          <OrderLookupCard />
        </div>
        <OrdersList orders={orders} />
      </div>
    </div>
  );
}

function PointsCard({ points }: { points: number }) {
  const { next, missing, progress, unlockedIds } = getRewardProgress(points);
  const percent = Math.round(progress * 100);

  return (
    <section aria-labelledby="puntos" className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
      <h2 id="puntos" className="text-lg font-bold">
        Puntos acumulados
      </h2>
      <p className="mt-2 text-4xl font-extrabold tabular-nums text-primary">
        {formatNumber(points)} <span className="text-base font-semibold text-muted">pts</span>
      </p>

      <div className="mt-4">
        <div
          role="progressbar"
          aria-label={next ? `Progreso hacia ${next.title}` : 'Todas las recompensas desbloqueadas'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2.5 overflow-hidden rounded-full bg-background ring-1 ring-line"
        >
          <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">
          {next ? (
            <>
              Te faltan <strong className="font-semibold text-primary">{formatNumber(missing)} pts</strong> para:{' '}
              {next.title}.
            </>
          ) : (
            'Desbloqueaste todas las recompensas disponibles.'
          )}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Recompensas</h3>
        <span className="rounded-full bg-warm px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent ring-1 ring-accent/20">
          {PREVIEW_LABEL}
        </span>
      </div>
      <ul className="mt-3 grid gap-3">
        {LOYALTY_REWARDS.map((reward) => {
          const unlocked = unlockedIds.has(reward.id);
          return (
            <li
              key={reward.id}
              className={`flex items-start gap-3 rounded-2xl p-3.5 ${
                unlocked ? 'bg-warm ring-1 ring-accent/20' : 'bg-background'
              }`}
            >
              <span
                className={`inline-flex h-8 min-w-16 shrink-0 items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums ${
                  unlocked ? 'bg-accent text-white' : 'bg-surface text-primary ring-1 ring-line'
                }`}
              >
                {formatNumber(reward.points)} pts
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-primary">{reward.title}</span>
                <span className="block text-xs text-muted">
                  {unlocked ? 'Desbloqueada · canje disponible en la Fase 2.' : reward.description}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OrdersList({ orders }: { orders: Order[] }) {
  return (
    <section aria-labelledby="mis-pedidos" className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="mis-pedidos" className="text-lg font-bold">
          Mis pedidos
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
          <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
          Seguimiento en vivo
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="mt-5 rounded-2xl bg-background p-6 text-center">
          <p className="text-sm text-muted">Aún no tienes pedidos con esta cuenta.</p>
          <a href="/#catalogo" className={`${BUTTON_PRIMARY} mt-4`}>
            Explorar catálogo
          </a>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl bg-background p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-mono text-base font-bold text-primary">{order.code}</p>
                <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
              </div>
              <ul className="mt-2 text-sm text-ink">
                {order.items.map((item) => (
                  <li key={item.productId}>
                    {item.quantity} × {item.productName}
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold text-primary">Total {formatCop(order.totalCop)}</span>
                <span className="text-muted">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                <span className={order.pointsEarned > 0 ? 'font-semibold text-accent' : 'text-muted'}>
                  {order.pointsEarned > 0 ? `+${formatNumber(order.pointsEarned)} pts` : '0 pts (invitado)'}
                </span>
              </div>
              <div className="mt-4">
                <OrderStatusTracker status={order.status} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-5 text-xs text-muted">
        Aquí aparecen los pedidos hechos con el correo de tu cuenta. Si compraste como invitado con
        otro correo, usa la consulta por código.
      </p>
    </section>
  );
}
