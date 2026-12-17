import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { b2bLeadRepository, isRepositoryError } from '../../../services';
import { NeighborhoodField, TextAreaField, TextField } from '../../../shared/components/FormFields';
import {
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  FIELD_ERROR,
  FIELD_INPUT,
  FIELD_LABEL,
} from '../../../shared/components/formStyles';
import {
  BRAND,
  SERVICE_NEIGHBORHOODS,
  buildWhatsAppUrl,
  resolveNeighborhood,
} from '../../../shared/constants/brand';
import {
  B2B_BUSINESS_TYPES,
  type B2BBusinessType,
  type B2BLead,
} from '../../../shared/types/domain';
import { formatDateTime } from '../../../shared/utils/format';
import {
  VALIDATION_MESSAGES,
  isValidColombianMobile,
  normalizeMobile,
} from '../../../shared/utils/validation';
import { MONTHLY_BOTTLE_PRESETS } from '../data/b2bContent';

type FieldKey = 'businessName' | 'contactName' | 'phone' | 'neighborhood' | 'bottles';

interface QuoteForm {
  businessName: string;
  businessType: B2BBusinessType;
  contactName: string;
  phone: string;
  neighborhoodOption: string;
  neighborhoodOther: string;
  bottles: string;
  notes: string;
}

const EMPTY_FORM: QuoteForm = {
  businessName: '',
  businessType: 'Licorera',
  contactName: '',
  phone: '',
  neighborhoodOption: SERVICE_NEIGHBORHOODS[0],
  neighborhoodOther: '',
  bottles: '12',
  notes: '',
};

const FIELD_ORDER: readonly FieldKey[] = ['businessName', 'contactName', 'phone', 'neighborhood', 'bottles'];
const MAX_MONTHLY_BOTTLES = 5000;
const LAST_PRESET = MONTHLY_BOTTLE_PRESETS[MONTHLY_BOTTLE_PRESETS.length - 1];

/** Referencia corta y legible para el equipo comercial, ej. "B2B-3F9A1C". */
function leadReference(lead: B2BLead): string {
  return `B2B-${lead.id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()}`;
}

function buildLeadWhatsAppMessage(lead: B2BLead): string {
  return [
    `Hola, ${BRAND.name}. Quiero ser aliado B2B (solicitud ${leadReference(lead)}):`,
    `• Establecimiento: ${lead.businessName} (${lead.businessType})`,
    `• Contacto: ${lead.contactName} · ${lead.phone}`,
    `• Barrio: ${lead.neighborhood}, ${BRAND.location.city}`,
    `• Botellas mensuales estimadas: ${lead.estimatedMonthlyBottles}`,
    ...(lead.notes ? [`• Notas: ${lead.notes}`] : []),
    'Quedo atento a la cotización formal.',
  ].join('\n');
}

/** Formulario de cotización B2B. Registra el lead en estado "Nuevo". */
export default function B2BQuoteForm() {
  const uid = useId();
  const [form, setForm] = useState<QuoteForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lead, setLead] = useState<B2BLead | null>(null);
  const confirmationRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (lead) confirmationRef.current?.focus();
  }, [lead]);

  const fieldId = (field: string) => `${uid}-${field}`;
  const update = <K extends keyof QuoteForm>(key: K, value: QuoteForm[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const validate = (): Partial<Record<FieldKey, string>> => {
    const next: Partial<Record<FieldKey, string>> = {};
    if (form.businessName.trim().length < 2) next.businessName = 'Escribe el nombre del establecimiento.';
    if (form.contactName.trim().length < 3) next.contactName = VALIDATION_MESSAGES.name;
    if (!isValidColombianMobile(form.phone)) next.phone = VALIDATION_MESSAGES.mobile;
    if (!resolveNeighborhood(form.neighborhoodOption, form.neighborhoodOther)) {
      next.neighborhood = VALIDATION_MESSAGES.neighborhoodOther;
    }
    const bottles = Number(form.bottles);
    if (!Number.isInteger(bottles) || bottles < 1 || bottles > MAX_MONTHLY_BOTTLES) {
      next.bottles = `Escribe un número entero entre 1 y ${MAX_MONTHLY_BOTTLES}.`;
    }
    return next;
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      const target = firstInvalid === 'neighborhood' ? 'neighborhood-other' : firstInvalid;
      document.getElementById(fieldId(target))?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const created = await b2bLeadRepository.createLead({
        businessName: form.businessName.trim(),
        businessType: form.businessType,
        contactName: form.contactName.trim(),
        phone: normalizeMobile(form.phone),
        neighborhood: resolveNeighborhood(form.neighborhoodOption, form.neighborhoodOther),
        estimatedMonthlyBottles: Number(form.bottles),
        notes: form.notes.trim() || undefined,
      });
      setLead(created);
    } catch (error) {
      if (isRepositoryError(error, 'VALIDATION')) {
        setSubmitError(`Revisa los datos: ${error.message}`);
      } else if (isRepositoryError(error)) {
        setSubmitError(error.message);
      } else {
        setSubmitError('No pudimos registrar la solicitud. Intenta de nuevo en unos segundos.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setLead(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitError(null);
  };

  if (lead) {
    return (
      <div className="rounded-3xl bg-surface shadow-card ring-1 ring-line">
        <div className="rounded-t-3xl bg-primary px-6 py-7 text-white sm:px-8">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
            <svg className="size-6 text-accent-soft" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
            </svg>
          </span>
          <h3
            ref={confirmationRef}
            tabIndex={-1}
            className="mt-4 text-2xl font-extrabold text-white outline-none"
          >
            Solicitud registrada
          </h3>
          <p className="mt-1 text-sm text-white/80">
            Referencia <span className="font-mono font-bold text-white">{leadReference(lead)}</span> ·{' '}
            {formatDateTime(lead.createdAt)}
          </p>
        </div>

        <div className="space-y-5 p-6 sm:p-8">
          <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
            Estado:
            <span className="rounded-full bg-warm px-2.5 py-0.5 text-xs font-bold text-accent ring-1 ring-accent/20">
              {lead.status}
            </span>
            <span className="text-muted">· Visible en el panel /admin (Fase 5).</span>
          </p>

          <dl className="grid gap-3 rounded-2xl bg-background p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Establecimiento</dt>
              <dd className="font-semibold text-primary">
                {lead.businessName} · {lead.businessType}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Contacto</dt>
              <dd className="font-semibold text-primary">
                {lead.contactName} · {lead.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Barrio</dt>
              <dd className="font-semibold text-primary">{lead.neighborhood}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Botellas mensuales estimadas</dt>
              <dd className="font-semibold text-primary">{lead.estimatedMonthlyBottles}</dd>
            </div>
            {lead.notes && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Notas</dt>
                <dd className="text-primary">{lead.notes}</dd>
              </div>
            )}
          </dl>

          <p className="text-sm leading-relaxed text-muted">
            Te escribiremos por WhatsApp para validar tu zona y enviarte la cotización formal. Si
            prefieres adelantarte, envíanos el resumen ahora.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={buildWhatsAppUrl(buildLeadWhatsAppMessage(lead))}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BUTTON_PRIMARY} flex-1`}
            >
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7z" />
                <path d="M9 9.5c.5 2.5 2.5 4.5 5 5" />
              </svg>
              Enviar resumen por WhatsApp comercial
            </a>
            <button type="button" onClick={handleReset} className={`${BUTTON_SECONDARY} h-12`}>
              Registrar otra solicitud
            </button>
          </div>
          {BRAND.whatsapp.isDemo && (
            <p className="text-xs text-muted">WhatsApp con número de demostración.</p>
          )}
        </div>
      </div>
    );
  }

  const bottlesValue = Number(form.bottles);

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-7"
      aria-labelledby={fieldId('title')}
    >
      <h3 id={fieldId('title')} className="text-xl font-bold">
        Solicita tu cotización
      </h3>
      <p className="mt-1 text-sm text-muted">Sin compromiso. Te respondemos por WhatsApp.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <TextField
          id={fieldId('businessName')}
          label="Nombre del establecimiento"
          value={form.businessName}
          onChange={(event) => update('businessName', event.target.value)}
          autoComplete="organization"
          placeholder="Ej. Licorera La Esquina"
          required
          error={errors.businessName}
          className="sm:col-span-2"
        />

        <fieldset className="sm:col-span-2">
          <legend className={FIELD_LABEL}>Tipo de negocio</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {B2B_BUSINESS_TYPES.map((type) => {
              const selected = form.businessType === type;
              return (
                <label
                  key={type}
                  className={`flex cursor-pointer items-center justify-center rounded-xl px-3 py-2.5 text-center text-sm font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                    selected
                      ? 'bg-primary text-white'
                      : 'bg-background text-primary ring-1 ring-line hover:ring-primary/40'
                  }`}
                >
                  <input
                    type="radio"
                    name={fieldId('businessType')}
                    value={type}
                    checked={selected}
                    onChange={() => update('businessType', type)}
                    className="sr-only"
                  />
                  {type}
                </label>
              );
            })}
          </div>
        </fieldset>

        <TextField
          id={fieldId('contactName')}
          label="Nombre de contacto"
          value={form.contactName}
          onChange={(event) => update('contactName', event.target.value)}
          autoComplete="name"
          required
          error={errors.contactName}
        />
        <TextField
          id={fieldId('phone')}
          label="Teléfono / WhatsApp"
          type="tel"
          inputMode="tel"
          placeholder="300 123 4567"
          value={form.phone}
          onChange={(event) => update('phone', event.target.value)}
          autoComplete="tel"
          required
          error={errors.phone}
        />

        <NeighborhoodField
          id={fieldId('neighborhood')}
          option={form.neighborhoodOption}
          other={form.neighborhoodOther}
          onOptionChange={(value) => update('neighborhoodOption', value)}
          onOtherChange={(value) => update('neighborhoodOther', value)}
          error={errors.neighborhood}
          className="sm:col-span-2"
        />

        <div className="sm:col-span-2">
          <label htmlFor={fieldId('bottles')} className={FIELD_LABEL}>
            Botellas mensuales estimadas
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Valores sugeridos">
              {MONTHLY_BOTTLE_PRESETS.map((preset) => {
                const isLast = preset === LAST_PRESET;
                const active = isLast ? bottlesValue >= preset : bottlesValue === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('bottles', String(preset))}
                    className={`h-11 min-w-14 rounded-xl px-3 text-sm font-bold tabular-nums transition-colors ${
                      active
                        ? 'bg-primary text-white'
                        : 'bg-background text-primary ring-1 ring-line hover:ring-primary/40'
                    }`}
                  >
                    {preset}
                    {isLast && '+'}
                  </button>
                );
              })}
            </div>
            <input
              id={fieldId('bottles')}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_MONTHLY_BOTTLES}
              step={1}
              value={form.bottles}
              onChange={(event) => update('bottles', event.target.value)}
              aria-invalid={errors.bottles ? true : undefined}
              aria-describedby={errors.bottles ? `${fieldId('bottles')}-error` : `${fieldId('bottles')}-hint`}
              className={`${FIELD_INPUT} sm:max-w-32`}
            />
          </div>
          {errors.bottles ? (
            <p id={`${fieldId('bottles')}-error`} className={FIELD_ERROR}>
              {errors.bottles}
            </p>
          ) : (
            <p id={`${fieldId('bottles')}-hint`} className="mt-1 text-xs text-muted">
              Elige un valor sugerido o escribe tu estimado. Lote mínimo de referencia: 6 botellas.
            </p>
          )}
        </div>

        <TextAreaField
          id={fieldId('notes')}
          label="Notas o comentarios"
          optional
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Ej. horario de recepción, venta por shot, material de exhibición…"
          maxLength={400}
          className="sm:col-span-2"
        />
      </div>

      <div role="alert" aria-live="assertive">
        {submitError && (
          <p className="mt-4 rounded-xl bg-warm p-3 text-sm font-medium text-accent ring-1 ring-accent/20">
            {submitError}
          </p>
        )}
      </div>

      <button type="submit" disabled={submitting} className={`${BUTTON_PRIMARY} mt-6 w-full`}>
        {submitting ? 'Registrando solicitud…' : 'Solicitar cotización'}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        Al enviar, tu solicitud queda registrada en estado «Nuevo» para el equipo comercial. Los
        datos de la demo se guardan solo en este navegador.
      </p>
    </form>
  );
}
