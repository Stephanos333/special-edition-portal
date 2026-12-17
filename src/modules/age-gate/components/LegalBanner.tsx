import { LEGAL_NOTICE_LIST } from '../../../shared/constants/brand';

interface LegalBannerProps {
  className?: string;
}

/** Franja compacta con el aviso legal de consumo responsable. Se puede renderizar sin hidratar. */
export default function LegalBanner({ className = '' }: LegalBannerProps) {
  return (
    <aside
      aria-label="Aviso legal de consumo responsable"
      className={`border-y border-accent/15 bg-warm ${className}`.trim()}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-2.5 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
        <span className="inline-flex shrink-0 items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-accent">
          <span
            className="inline-flex h-5 items-center rounded-full bg-accent px-2 text-[10px] text-white"
            aria-hidden="true"
          >
            +18
          </span>
          Consumo responsable
        </span>
        <p className="text-xs leading-snug text-primary/85">
          {LEGAL_NOTICE_LIST.map((notice, index) => (
            <span key={notice}>
              {index > 0 && (
                <span className="mx-2 hidden text-accent/40 sm:inline" aria-hidden="true">
                  •
                </span>
              )}
              <span className={index > 0 ? 'block sm:inline' : undefined}>{notice}</span>
            </span>
          ))}
        </p>
      </div>
    </aside>
  );
}
