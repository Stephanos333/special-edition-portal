import { useState } from 'react';
import { b2bLeadRepository, isRepositoryError } from '../../../services';
import { BRAND, buildWhatsAppUrl } from '../../../shared/constants/brand';
import {
  B2B_LEAD_STATUSES,
  type B2BLead,
  type B2BLeadStatus,
} from '../../../shared/types/domain';
import { formatDateTime, formatNumber } from '../../../shared/utils/format';
import { leadReference } from '../../b2b/utils/leadReference';
import { LEAD_STATUS_STYLES, countBy } from '../utils/adminStatus';
import {
  EmptyState,
  NoticeBar,
  StatusBadge,
  StatusFilter,
  StatusSelect,
  WhatsAppLink,
  type AdminNotice,
} from './AdminControls';

interface B2BLeadsTabProps {
  leads: B2BLead[];
}

function leadWhatsAppUrl(lead: B2BLead): string {
  return buildWhatsAppUrl(
    `Hola ${lead.contactName}, te escribimos de ${BRAND.name} por tu solicitud ${leadReference(lead)} para ${lead.businessName}. Queremos coordinar tu cotización de Fireball 750 ml.`,
    lead.phone,
  );
}

/** Pestaña "Leads B2B": filtro por estado, detalle del negocio y cambio de estado. */
export default function B2BLeadsTab({ leads }: B2BLeadsTabProps) {
  const [filter, setFilter] = useState<B2BLeadStatus | 'Todos'>('Todos');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  const visible = filter === 'Todos' ? leads : leads.filter((lead) => lead.status === filter);
  const counts = countBy(leads, (lead) => lead.status);

  const handleStatusChange = async (lead: B2BLead, nextStatus: B2BLeadStatus) => {
    if (nextStatus === lead.status) return;
    setUpdatingId(lead.id);
    try {
      await b2bLeadRepository.updateLeadStatus(lead.id, nextStatus);
      setNotice({ kind: 'success', text: `${lead.businessName} pasó a «${nextStatus}».` });
    } catch (error) {
      setNotice({
        kind: 'error',
        text: isRepositoryError(error) ? error.message : `No pudimos actualizar ${lead.businessName}.`,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StatusFilter
        label="Filtrar solicitudes B2B por estado"
        statuses={B2B_LEAD_STATUSES}
        value={filter}
        onChange={setFilter}
        counts={counts}
        total={leads.length}
      />
      <NoticeBar notice={notice} onDismiss={() => setNotice(null)} />

      {visible.length === 0 ? (
        <EmptyState
          title={filter === 'Todos' ? 'Aún no hay solicitudes B2B' : `No hay solicitudes en «${filter}»`}
          description={
            filter === 'Todos'
              ? 'Las solicitudes del formulario de /aliados aparecerán aquí al instante.'
              : 'Prueba con otro estado o vuelve a «Todos».'
          }
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((lead) => (
            <li key={lead.id} className="flex flex-col rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-muted">
                    {leadReference(lead)} · {formatDateTime(lead.createdAt)}
                  </p>
                  <p className="mt-1 text-base font-bold text-primary">{lead.businessName}</p>
                </div>
                <StatusBadge label={lead.status} className={LEAD_STATUS_STYLES[lead.status]} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">Tipo</dt>
                  <dd className="font-semibold text-ink">{lead.businessType}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Botellas / mes</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    {formatNumber(lead.estimatedMonthlyBottles)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Contacto</dt>
                  <dd className="text-ink">{lead.contactName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Teléfono</dt>
                  <dd className="tabular-nums text-ink">{lead.phone}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted">Barrio</dt>
                  <dd className="text-ink">{lead.neighborhood}</dd>
                </div>
                {lead.notes && (
                  <div className="col-span-2">
                    <dt className="text-xs text-muted">Notas</dt>
                    <dd className="rounded-lg bg-background p-2 text-ink">{lead.notes}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-auto pt-4">
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3">
                  <StatusSelect
                    value={lead.status}
                    statuses={B2B_LEAD_STATUSES}
                    onChange={(next) => void handleStatusChange(lead, next)}
                    ariaLabel={`Estado de la solicitud de ${lead.businessName}`}
                    disabled={updatingId === lead.id}
                  />
                  <WhatsAppLink href={leadWhatsAppUrl(lead)} label={`Contactar a ${lead.businessName} por WhatsApp`} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
