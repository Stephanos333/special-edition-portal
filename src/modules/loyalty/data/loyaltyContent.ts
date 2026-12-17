/** Contenido del módulo de cuenta y fidelización. */
import { BRAND, COMMERCE_RULES } from '../../../shared/constants/brand';
import type { OrderStatus } from '../../../shared/types/domain';
import { formatCop } from '../../../shared/utils/format';

/** Etiqueta de las recompensas que aún no se pueden canjear. */
export const PREVIEW_LABEL = 'Preview Fase 2';

export interface AccountBenefit {
  title: string;
  description: string;
  /** `preview`: beneficio anunciado, aún no disponible. */
  status: 'available' | 'preview';
}

export const ACCOUNT_BENEFITS: readonly AccountBenefit[] = [
  {
    title: 'Seguimiento de pedidos',
    description:
      'Consulta en vivo el estado de cada pedido: Pendiente, Confirmado, Pagado o Entregado.',
    status: 'available',
  },
  {
    title: 'Puntos en cada compra',
    description: `Acumulas 1 punto por cada ${formatCop(COMMERCE_RULES.copPerLoyaltyPoint)} de subtotal en compras con tu cuenta.`,
    status: 'available',
  },
  {
    title: 'Promociones y ediciones futuras',
    description: 'Acceso anticipado a nuevas ediciones especiales y beneficios exclusivos.',
    status: 'preview',
  },
];

export interface LoyaltyReward {
  id: string;
  points: number;
  title: string;
  description: string;
}

export const LOYALTY_REWARDS: readonly LoyaltyReward[] = [
  {
    id: 'domicilio-gratis',
    points: 250,
    title: `Domicilio sin costo en ${BRAND.location.neighborhood}`,
    description: 'Tu próximo pedido llega sin tarifa de domicilio.',
  },
  {
    id: 'kit-vasos',
    points: 500,
    title: 'Kit de 4 vasos de shot Special Edition',
    description: 'Vasos de shot con la marca, para servir bien frío.',
  },
  {
    id: 'descuento-edicion',
    points: 1000,
    title: 'Descuento exclusivo en la próxima edición especial',
    description: 'Precio preferencial cuando llegue una nueva referencia a la vitrina.',
  },
];

export interface RewardProgress {
  /** Próxima recompensa por desbloquear, o `null` si ya se desbloquearon todas. */
  next: LoyaltyReward | null;
  /** Puntos que faltan para `next`. */
  missing: number;
  /** Avance de 0 a 1 entre la recompensa anterior y `next`. */
  progress: number;
  unlockedIds: ReadonlySet<string>;
}

export function getRewardProgress(points: number): RewardProgress {
  const unlocked = LOYALTY_REWARDS.filter((reward) => points >= reward.points);
  const next = LOYALTY_REWARDS.find((reward) => points < reward.points) ?? null;
  const floor = unlocked.at(-1)?.points ?? 0;
  const progress = next ? (points - floor) / (next.points - floor) : 1;
  return {
    next,
    missing: next ? next.points - points : 0,
    progress: Math.min(1, Math.max(0, progress)),
    unlockedIds: new Set(unlocked.map((reward) => reward.id)),
  };
}

export const ORDER_STATUS_DESCRIPTIONS: Readonly<Record<OrderStatus, string>> = {
  Pendiente: 'Recibimos tu pedido simulado.',
  Confirmado: 'Validamos stock y datos de entrega.',
  Pagado: 'Pago registrado.',
  Entregado: 'Pedido entregado.',
};
