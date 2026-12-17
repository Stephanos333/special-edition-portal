/** Formateadores compartidos (es-CO, zona horaria de Medellín). */

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('es-CO');

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

/** Pesos colombianos sin decimales, ej. "$ 129.900". */
export function formatCop(value: number): string {
  return copFormatter.format(value);
}

/** Entero con separador de miles, ej. "1.250". */
export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** Fecha y hora en Medellín. Devuelve el texto original si no es una fecha válida. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateTimeFormatter.format(date);
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long',
  timeZone: 'America/Bogota',
});

/** Fecha larga en Medellín, ej. "14 de diciembre de 2026". */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date);
}

/** "1 botella" / "3 botellas". */
export function formatCount(count: number, singular: string, plural: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}
