import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { OTHER_NEIGHBORHOOD, SERVICE_NEIGHBORHOODS } from '../constants/brand';
import { FIELD_ERROR, FIELD_HINT, FIELD_INPUT, FIELD_LABEL } from './formStyles';

function describedBy(...ids: Array<string | undefined>): string | undefined {
  const value = ids.filter(Boolean).join(' ');
  return value || undefined;
}

interface FieldChrome {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  className?: string;
}

function FieldLabel({ id, label, optional }: Pick<FieldChrome, 'id' | 'label' | 'optional'>) {
  return (
    <label htmlFor={id} className={FIELD_LABEL}>
      {label}
      {optional && <span className="ml-1 font-normal text-muted">(opcional)</span>}
    </label>
  );
}

function FieldMessages({ id, hint, error }: Pick<FieldChrome, 'id' | 'hint' | 'error'>) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className={FIELD_HINT}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={FIELD_ERROR}>
          {error}
        </p>
      )}
    </>
  );
}

type TextFieldProps = FieldChrome & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'>;

export function TextField({ id, label, hint, error, optional, className, ...input }: TextFieldProps) {
  return (
    <div className={className}>
      <FieldLabel id={id} label={label} optional={optional} />
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className={FIELD_INPUT}
        {...input}
      />
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

type TextAreaFieldProps = FieldChrome &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'>;

export function TextAreaField({
  id,
  label,
  hint,
  error,
  optional,
  className,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <div className={className}>
      <FieldLabel id={id} label={label} optional={optional} />
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className={`${FIELD_INPUT} min-h-24 resize-y`}
        {...textarea}
      />
      <FieldMessages id={id} hint={hint} error={error} />
    </div>
  );
}

interface NeighborhoodFieldProps {
  id: string;
  option: string;
  other: string;
  onOptionChange: (value: string) => void;
  onOtherChange: (value: string) => void;
  error?: string;
  label?: string;
  className?: string;
}

/** Selector de barrio de Medellín con campo libre para "Otro sector de Medellín". */
export function NeighborhoodField({
  id,
  option,
  other,
  onOptionChange,
  onOtherChange,
  error,
  label = 'Barrio en Medellín',
  className,
}: NeighborhoodFieldProps) {
  const isOther = option === OTHER_NEIGHBORHOOD;
  return (
    <div className={className}>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <select
        id={id}
        value={option}
        onChange={(event) => onOptionChange(event.target.value)}
        aria-invalid={error && !isOther ? true : undefined}
        className={FIELD_INPUT}
      >
        {SERVICE_NEIGHBORHOODS.map((neighborhood) => (
          <option key={neighborhood} value={neighborhood}>
            {neighborhood}
          </option>
        ))}
      </select>
      {isOther && (
        <input
          id={`${id}-other`}
          type="text"
          value={other}
          onChange={(event) => onOtherChange(event.target.value)}
          placeholder="Escribe tu sector o barrio de Medellín"
          aria-label="Sector o barrio de Medellín"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete="address-level3"
          className={FIELD_INPUT}
        />
      )}
      {error && (
        <p id={`${id}-error`} className={FIELD_ERROR}>
          {error}
        </p>
      )}
    </div>
  );
}
