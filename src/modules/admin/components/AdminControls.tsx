/** Controles reutilizables del panel admin (filtros, selector de estado, WhatsApp, avisos). */

export interface AdminNotice {
  kind: 'success' | 'error';
  text: string;
}

interface StatusFilterProps<S extends string> {
  label: string;
  statuses: readonly S[];
  value: S | 'Todos';
  onChange: (value: S | 'Todos') => void;
  counts: Partial<Record<S, number>>;
  total: number;
}

/** Filtro rápido por estado: "Todos" + cada estado, con su conteo. */
export function StatusFilter<S extends string>({
  label,
  statuses,
  value,
  onChange,
  counts,
  total,
}: StatusFilterProps<S>) {
  const options: Array<{ value: S | 'Todos'; count: number }> = [
    { value: 'Todos', count: total },
    ...statuses.map((status) => ({ value: status, count: counts[status] ?? 0 })),
  ];

  return (
    <div role="group" aria-label={label} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
              active
                ? 'bg-primary text-white'
                : 'bg-surface text-primary ring-1 ring-line hover:ring-primary/40'
            }`}
          >
            {option.value}
            <span
              className={`rounded-full px-1.5 text-xs tabular-nums ${
                active ? 'bg-white/20 text-white' : 'bg-background text-muted'
              }`}
            >
              {option.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface StatusSelectProps<S extends string> {
  value: S;
  statuses: readonly S[];
  onChange: (value: S) => void;
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}

/** Selector de estado compacto (usa aria-label: puede repetirse en tarjeta y tabla). */
export function StatusSelect<S extends string>({
  value,
  statuses,
  onChange,
  ariaLabel,
  disabled,
  className = '',
}: StatusSelectProps<S>) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as S)}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`h-10 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-primary shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-wait disabled:opacity-60 ${className}`}
    >
      {statuses.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

export function StatusBadge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${className}`}>
      {label}
    </span>
  );
}

/** Botón compacto para abrir WhatsApp con un mensaje prellenado. */
export function WhatsAppLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-primary/20 bg-surface px-3 text-sm font-semibold text-primary transition-colors hover:bg-background"
    >
      <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7z" />
        <path d="M9 9.5c.5 2.5 2.5 4.5 5 5" />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}

/** Aviso del resultado de la última acción (anunciado a lectores de pantalla). */
export function NoticeBar({ notice, onDismiss }: { notice: AdminNotice | null; onDismiss: () => void }) {
  return (
    <div role="status" aria-live="polite">
      {notice && (
        <p
          className={`flex items-start justify-between gap-3 rounded-xl p-3 text-sm font-medium ${
            notice.kind === 'error'
              ? 'bg-warm text-accent ring-1 ring-accent/20'
              : 'bg-background text-primary ring-1 ring-line'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar aviso"
            className="shrink-0 rounded-md px-1 text-base leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </p>
      )}
    </div>
  );
}

/** Estado vacío amable para listados filtrados. */
export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line bg-surface/60 p-8 text-center">
      <p className="text-base font-semibold text-primary">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{description}</p>
    </div>
  );
}

/** Badge de las pestañas en modo roadmap. */
export function RoadmapBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warm px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent ring-1 ring-accent/25">
      <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
      Próximamente · Fase 2
    </span>
  );
}
