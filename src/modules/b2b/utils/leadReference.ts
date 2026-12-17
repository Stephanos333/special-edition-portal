import type { B2BLead } from '../../../shared/types/domain';

/** Referencia corta y legible de un lead para el equipo comercial, ej. "B2B-3F9A1C". */
export function leadReference(lead: Pick<B2BLead, 'id'>): string {
  return `B2B-${lead.id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()}`;
}
