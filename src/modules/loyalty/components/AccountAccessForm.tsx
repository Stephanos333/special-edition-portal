import { useId, useRef, useState, type KeyboardEvent, type SubmitEvent } from 'react';
import { isRepositoryError, userRepository } from '../../../services';
import { NeighborhoodField, TextField } from '../../../shared/components/FormFields';
import { BUTTON_NAVY } from '../../../shared/components/formStyles';
import { resolveNeighborhood, splitNeighborhood } from '../../../shared/constants/brand';
import type { UserProfile } from '../../../shared/types/domain';
import {
  VALIDATION_MESSAGES,
  isValidColombianMobile,
  isValidEmail,
  normalizeMobile,
} from '../../../shared/utils/validation';

type Tab = 'register' | 'signin';
type RegisterField = 'name' | 'email' | 'phone' | 'neighborhood';

export interface AccountPrefill {
  name?: string;
  email?: string;
  phone?: string;
  neighborhood?: string;
}

interface AccountAccessFormProps {
  defaultTab?: Tab;
  prefill?: AccountPrefill;
  onAuthenticated?: (user: UserProfile) => void;
}

const GENERIC_ERROR = 'No pudimos completar la operación. Intenta de nuevo en unos segundos.';

/**
 * Pestañas "Crear cuenta (simulado)" e "Iniciar sesión" por correo.
 * Se usa en /mi-cuenta y dentro del checkout (modo registrado) sin perder el carrito.
 */
export default function AccountAccessForm({
  defaultTab = 'register',
  prefill,
  onAuthenticated,
}: AccountAccessFormProps) {
  const uid = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ register: null, signin: null });
  const [tab, setTab] = useState<Tab>(defaultTab);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const initialNeighborhood = splitNeighborhood(prefill?.neighborhood ?? '');
  const [name, setName] = useState(prefill?.name ?? '');
  const [email, setEmail] = useState(prefill?.email ?? '');
  const [phone, setPhone] = useState(prefill?.phone ?? '');
  const [neighborhoodOption, setNeighborhoodOption] = useState(initialNeighborhood.option);
  const [neighborhoodOther, setNeighborhoodOther] = useState(initialNeighborhood.other);
  const [registerErrors, setRegisterErrors] = useState<Partial<Record<RegisterField, string>>>({});
  const [emailTaken, setEmailTaken] = useState(false);

  const [signInEmail, setSignInEmail] = useState(prefill?.email ?? '');
  const [signInError, setSignInError] = useState<string | null>(null);
  const [accountMissing, setAccountMissing] = useState(false);

  const fieldId = (field: string) => `${uid}-${field}`;
  const focusField = (field: string) => document.getElementById(fieldId(field))?.focus();

  const switchTab = (next: Tab, focus = false) => {
    setTab(next);
    setFormError(null);
    if (focus) tabRefs.current[next]?.focus();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    switchTab(tab === 'register' ? 'signin' : 'register', true);
  };

  const handleRegister = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const neighborhood = resolveNeighborhood(neighborhoodOption, neighborhoodOther);
    const errors: Partial<Record<RegisterField, string>> = {};
    if (name.trim().length < 3) errors.name = VALIDATION_MESSAGES.name;
    if (!isValidEmail(email)) errors.email = VALIDATION_MESSAGES.email;
    if (!isValidColombianMobile(phone)) errors.phone = VALIDATION_MESSAGES.mobile;
    if (!neighborhood) errors.neighborhood = VALIDATION_MESSAGES.neighborhoodOther;

    setRegisterErrors(errors);
    setFormError(null);
    setEmailTaken(false);
    const firstInvalid = (['name', 'email', 'phone', 'neighborhood'] as const).find((f) => errors[f]);
    if (firstInvalid) {
      focusField(firstInvalid === 'neighborhood' ? 'neighborhood-other' : `register-${firstInvalid}`);
      return;
    }

    setSubmitting(true);
    try {
      const user = await userRepository.registerUser({
        name: name.trim(),
        email,
        phone: normalizeMobile(phone),
        neighborhood,
      });
      onAuthenticated?.(user);
    } catch (error) {
      if (isRepositoryError(error, 'CONFLICT')) {
        setEmailTaken(true);
        setRegisterErrors({ email: 'Ya existe una cuenta con este correo.' });
        focusField('register-email');
      } else {
        setFormError(isRepositoryError(error) ? error.message : GENERIC_ERROR);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignIn = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setAccountMissing(false);
    if (!isValidEmail(signInEmail)) {
      setSignInError(VALIDATION_MESSAGES.email);
      focusField('signin-email');
      return;
    }
    setSignInError(null);

    setSubmitting(true);
    try {
      const user = await userRepository.signInByEmail(signInEmail);
      if (user) {
        onAuthenticated?.(user);
      } else {
        setAccountMissing(true);
        setSignInError('No encontramos una cuenta con este correo.');
        focusField('signin-email');
      }
    } catch (error) {
      setFormError(isRepositoryError(error) ? error.message : GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
      active ? 'bg-surface text-primary shadow-sm' : 'text-muted hover:text-primary'
    }`;

  return (
    <div>
      <div
        role="tablist"
        aria-label="Acceso a tu cuenta"
        className="flex gap-1 rounded-xl bg-background p-1"
      >
        {(
          [
            ['register', 'Crear cuenta (simulado)'],
            ['signin', 'Iniciar sesión'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            ref={(element) => {
              tabRefs.current[value] = element;
            }}
            type="button"
            role="tab"
            id={fieldId(`tab-${value}`)}
            aria-selected={tab === value}
            aria-controls={fieldId(`panel-${value}`)}
            tabIndex={tab === value ? 0 : -1}
            onClick={() => switchTab(value)}
            onKeyDown={handleTabKeyDown}
            className={tabClass(tab === value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'register' ? (
        <form
          id={fieldId('panel-register')}
          role="tabpanel"
          aria-labelledby={fieldId('tab-register')}
          onSubmit={handleRegister}
          noValidate
          className="mt-5 grid gap-4 sm:grid-cols-2"
        >
          <TextField
            id={fieldId('register-name')}
            label="Nombre completo"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            required
            error={registerErrors.name}
            className="sm:col-span-2"
          />
          <TextField
            id={fieldId('register-email')}
            label="Correo electrónico"
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            error={registerErrors.email}
          />
          <TextField
            id={fieldId('register-phone')}
            label="Celular / WhatsApp"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel"
            placeholder="300 123 4567"
            required
            error={registerErrors.phone}
          />
          <NeighborhoodField
            id={fieldId('neighborhood')}
            option={neighborhoodOption}
            other={neighborhoodOther}
            onOptionChange={setNeighborhoodOption}
            onOtherChange={setNeighborhoodOther}
            error={registerErrors.neighborhood}
            className="sm:col-span-2"
          />

          {emailTaken && (
            <p className="rounded-xl bg-warm p-3 text-sm text-primary sm:col-span-2">
              ¿Ya tienes cuenta?{' '}
              <button
                type="button"
                onClick={() => {
                  setSignInEmail(email);
                  switchTab('signin', true);
                }}
                className="font-semibold text-accent underline underline-offset-2"
              >
                Inicia sesión con {email.trim()}
              </button>
            </p>
          )}

          <div className="flex flex-col gap-2 sm:col-span-2">
            <button type="submit" disabled={submitting} className={BUTTON_NAVY}>
              {submitting ? 'Creando cuenta…' : 'Crear cuenta simulada'}
            </button>
            <p className="text-xs text-muted">
              Cuenta de demostración: los datos se guardan solo en este navegador.
            </p>
          </div>
        </form>
      ) : (
        <form
          id={fieldId('panel-signin')}
          role="tabpanel"
          aria-labelledby={fieldId('tab-signin')}
          onSubmit={handleSignIn}
          noValidate
          className="mt-5 space-y-4"
        >
          <TextField
            id={fieldId('signin-email')}
            label="Correo de tu cuenta"
            type="email"
            inputMode="email"
            value={signInEmail}
            onChange={(event) => setSignInEmail(event.target.value)}
            autoComplete="email"
            required
            hint="Demo sin contraseña: basta con el correo registrado en este navegador."
            error={signInError ?? undefined}
          />
          {accountMissing && (
            <p className="rounded-xl bg-warm p-3 text-sm text-primary">
              ¿Es tu primera vez?{' '}
              <button
                type="button"
                onClick={() => {
                  setEmail(signInEmail);
                  switchTab('register', true);
                }}
                className="font-semibold text-accent underline underline-offset-2"
              >
                Crea tu cuenta con este correo
              </button>
            </p>
          )}
          <button type="submit" disabled={submitting} className={`${BUTTON_NAVY} w-full`}>
            {submitting ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
        </form>
      )}

      <div role="alert" aria-live="assertive">
        {formError && (
          <p className="mt-4 rounded-xl bg-warm p-3 text-sm font-medium text-accent">{formError}</p>
        )}
      </div>
    </div>
  );
}
