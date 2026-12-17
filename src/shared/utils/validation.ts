/** Validaciones de formularios del lado del cliente (los repositorios validan de nuevo). */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Celular colombiano: 10 dígitos que empiezan por 3, con prefijo 57 opcional. */
const CO_MOBILE_PATTERN = /^(57)?3\d{9}$/;

export function digitsOnly(value: string): string {
  return value.replace(/\D+/g, '');
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidColombianMobile(value: string): boolean {
  return CO_MOBILE_PATTERN.test(digitsOnly(value));
}

/** Deja el celular en 10 dígitos (quita el prefijo 57 si viene). */
export function normalizeMobile(value: string): string {
  const digits = digitsOnly(value);
  return digits.length === 12 && digits.startsWith('57') ? digits.slice(2) : digits;
}

export const VALIDATION_MESSAGES = {
  required: 'Este campo es obligatorio.',
  name: 'Escribe tu nombre completo.',
  email: 'Escribe un correo válido, ej. nombre@correo.com.',
  mobile: 'Escribe un celular colombiano de 10 dígitos, ej. 300 123 4567.',
  neighborhoodOther: 'Escribe tu sector o barrio de Medellín.',
  address: 'Escribe la dirección de entrega, ej. Calle 80 # 80-00, apto 201.',
} as const;
