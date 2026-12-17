import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { BRAND, LEGAL_NOTICE_LIST } from '../../../shared/constants/brand';
import { STORAGE_KEYS, getItem, setItem } from '../../../services/storage/localStorageAdapter';

type GateStatus = 'prompt' | 'denied' | 'verified';

interface AgeVerificationRecord {
  verified: true;
  verifiedAt: string;
}

function isVerificationRecord(value: unknown): value is AgeVerificationRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { verified?: unknown }).verified === true
  );
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Puerta +18 bloqueante.
 * El HTML se prerenderiza visible; un script inline en <head> lo oculta antes
 * del primer pintado si `sei_v1_age_verified` ya existe, y al hidratar este
 * componente confirma el estado leyendo el almacenamiento.
 */
export default function AgeGateModal() {
  const [status, setStatus] = useState<GateStatus>('prompt');
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const deniedHeadingRef = useRef<HTMLHeadingElement>(null);

  // Estado inicial desde el almacenamiento (solo en el cliente).
  useEffect(() => {
    if (isVerificationRecord(getItem<unknown>(STORAGE_KEYS.ageVerified, null))) {
      setStatus('verified');
    }
  }, []);

  // Bloquea el scroll del fondo y mueve el foco mientras el modal está abierto.
  useEffect(() => {
    if (status === 'verified') return;

    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';

    if (status === 'prompt') confirmButtonRef.current?.focus();
    if (status === 'denied') deniedHeadingRef.current?.focus();

    return () => {
      body.style.overflow = previousOverflow;
    };
  }, [status]);

  const handleConfirm = useCallback(() => {
    const record: AgeVerificationRecord = { verified: true, verifiedAt: new Date().toISOString() };
    setItem(STORAGE_KEYS.ageVerified, record);
    document.documentElement.dataset.ageVerified = 'true';
    setStatus('verified');
  }, []);

  const handleDeny = useCallback(() => setStatus('denied'), []);
  const handleRetry = useCallback(() => setStatus('prompt'), []);

  // Mantiene el foco dentro del diálogo; Escape no cierra (bloqueo obligatorio).
  const handleKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) return;

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  if (status === 'verified') return null;

  const isDenied = status === 'denied';

  return (
    <div
      id="sei-age-gate"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-primary/90 p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={isDenied ? 'age-gate-denied-title' : 'age-gate-title'}
        aria-describedby={isDenied ? 'age-gate-denied-desc' : 'age-gate-desc'}
        onKeyDown={handleKeyDown}
        className="w-full max-w-md overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-black/5"
      >
        <div className="h-1.5 bg-accent" aria-hidden="true" />

        <div className="p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <span
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-accent text-sm font-extrabold text-accent"
              aria-hidden="true"
            >
              +{BRAND.legalAgeYears}
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-primary">{BRAND.name}</p>
              <p className="text-xs text-muted">{BRAND.location.label}</p>
            </div>
          </div>

          {isDenied ? (
            <div aria-live="polite">
              <h2
                id="age-gate-denied-title"
                ref={deniedHeadingRef}
                tabIndex={-1}
                className="text-xl font-bold outline-none sm:text-2xl"
              >
                Acceso restringido
              </h2>
              <p id="age-gate-denied-desc" className="mt-3 text-sm leading-relaxed text-muted">
                Gracias por tu sinceridad. Este sitio comercializa bebidas alcohólicas y, según la
                ley colombiana, su acceso está reservado a personas mayores de{' '}
                {BRAND.legalAgeYears} años. Te esperamos cuando cumplas la mayoría de edad.
              </p>
              <div className="mt-5 rounded-xl bg-warm p-4 text-sm text-primary">
                Mientras tanto, cuida tu salud y la de tus amigos: el alcohol no es para menores.
              </div>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-5 text-sm font-medium text-muted underline underline-offset-4 hover:text-primary"
              >
                Me equivoqué, volver a la pregunta
              </button>
            </div>
          ) : (
            <div>
              <h2 id="age-gate-title" className="text-xl font-bold sm:text-2xl">
                ¿Eres mayor de {BRAND.legalAgeYears} años?
              </h2>
              <p id="age-gate-desc" className="mt-3 text-sm leading-relaxed text-muted">
                Para ingresar debes confirmar que eres mayor de edad según la legislación
                colombiana. La venta de bebidas alcohólicas a menores de edad está prohibida.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <button
                  ref={confirmButtonRef}
                  type="button"
                  onClick={handleConfirm}
                  className="w-full rounded-xl bg-accent px-5 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-accent-hover"
                >
                  Sí, soy mayor de 18 años
                </button>
                <button
                  type="button"
                  onClick={handleDeny}
                  className="w-full rounded-xl border border-primary/20 bg-surface px-5 py-3.5 text-base font-semibold text-primary transition-colors hover:bg-background"
                >
                  No, soy menor de edad
                </button>
              </div>
            </div>
          )}

          <ul className="mt-6 space-y-1.5 border-t border-line pt-4 text-[11px] leading-snug text-muted sm:text-xs">
            {LEGAL_NOTICE_LIST.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
