import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  STORAGE_KEYS,
  b2bLeadRepository,
  catalogRepository,
  onStorageUpdated,
  orderRepository,
  resetDemoData,
} from '../../../services';
import type { B2BLead, Order, Product } from '../../../shared/types/domain';
import { needsRestock } from '../utils/adminStatus';
import AdminKpiStrip from './AdminKpiStrip';
import B2BLeadsTab from './B2BLeadsTab';
import InventoryTab from './InventoryTab';
import OrdersTab from './OrdersTab';
import RoadmapAccountingTab from './RoadmapAccountingTab';
import RoadmapDianTab from './RoadmapDianTab';

type TabId = 'orders' | 'inventory' | 'leads' | 'dian' | 'accounting';

interface AdminData {
  products: Product[];
  orders: Order[];
  leads: B2BLead[];
}

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: AdminData };

const SYNC_KEYS = new Set<string>([STORAGE_KEYS.products, STORAGE_KEYS.orders, STORAGE_KEYS.b2bLeads]);

/** Isla principal de /admin: KPIs, pestañas y sincronización en vivo con localStorage. */
export default function AdminDashboard() {
  const uid = useId();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [activeTab, setActiveTab] = useState<TabId>('orders');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const load = useCallback(async () => {
    try {
      const [products, orders, leads] = await Promise.all([
        catalogRepository.listProducts({ includeInactive: true }),
        orderRepository.listOrders(),
        b2bLeadRepository.listLeads(),
      ]);
      setState({ status: 'ready', data: { products, orders, leads } });
    } catch {
      setState({ status: 'error' });
    }
  }, []);

  useEffect(() => {
    void load();
    return onStorageUpdated(({ key }) => {
      if (SYNC_KEYS.has(key)) void load();
    });
  }, [load]);

  const handleReset = () => {
    resetDemoData();
    setConfirmingReset(false);
    setResetMessage('Datos de prueba restaurados: catálogo, pedidos, leads y usuarios de la demo.');
    void load();
  };

  if (state.status === 'loading') {
    return (
      <div className="animate-pulse space-y-4" aria-busy="true">
        <span className="sr-only" role="status">
          Cargando panel…
        </span>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-28 rounded-2xl bg-surface shadow-card" />
          ))}
        </div>
        <div className="h-96 rounded-3xl bg-surface shadow-card" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <p className="rounded-2xl bg-warm p-5 text-sm text-accent ring-1 ring-accent/15">
        No pudimos leer los datos de la demo en este navegador. Recarga la página o verifica que el
        almacenamiento local esté habilitado.
      </p>
    );
  }

  const { products, orders, leads } = state.data;
  const hasLowStock = products.some(needsRestock);
  const newLeads = leads.filter((lead) => lead.status === 'Nuevo').length;

  const tabs: Array<{ id: TabId; label: string; extra?: ReactNode; srExtra?: string }> = [
    { id: 'orders', label: 'Pedidos' },
    {
      id: 'inventory',
      label: 'Inventario',
      extra: hasLowStock ? <span className="size-2 rounded-full bg-accent" aria-hidden="true" /> : undefined,
      srExtra: hasLowStock ? ' (hay stock bajo)' : undefined,
    },
    {
      id: 'leads',
      label: 'Leads B2B',
      extra:
        newLeads > 0 ? (
          <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold tabular-nums text-white" aria-hidden="true">
            {newLeads}
          </span>
        ) : undefined,
      srExtra: newLeads > 0 ? ` (${newLeads} ${newLeads === 1 ? 'nueva' : 'nuevas'})` : undefined,
    },
    { id: 'dian', label: 'Facturación DIAN', extra: <PhaseTag />, srExtra: ' (Fase 2)' },
    { id: 'accounting', label: 'Contabilidad', extra: <PhaseTag />, srExtra: ' (Fase 2)' },
  ];

  const tabId = (id: TabId) => `${uid}-tab-${id}`;
  const panelId = (id: TabId) => `${uid}-panel-${id}`;

  const selectTab = (id: TabId, focus = false) => {
    setActiveTab(id);
    if (focus) tabRefs.current[id]?.focus();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex((tab) => tab.id === activeTab);
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    selectTab(tabs[next].id, true);
  };

  return (
    <div className="space-y-6">
      {/* Entorno y restauración */}
      <div className="flex flex-col gap-3 rounded-2xl bg-background p-4 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-ink">
          <svg className="mt-0.5 size-4 shrink-0 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span>
            <strong className="font-semibold">Modo prototipo local (localStorage).</strong> En producción
            (Fase 2) esta ruta estará protegida con Cloudflare Zero Trust y conectada a Cloudflare
            Workers + D1.
          </span>
        </p>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {confirmingReset ? (
            <>
              <span className="text-sm font-semibold text-accent" id={`${uid}-reset-q`}>
                ¿Restaurar todo?
              </span>
              <button
                type="button"
                onClick={handleReset}
                aria-describedby={`${uid}-reset-q ${uid}-reset-hint`}
                className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="inline-flex h-10 items-center rounded-xl border border-primary/20 bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-background"
              >
                Cancelar
              </button>
              <span id={`${uid}-reset-hint`} className="w-full text-xs text-muted sm:text-right">
                Se reemplazan catálogo, pedidos, leads y usuarios, y se vacían carrito y sesión.
              </span>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setResetMessage(null);
                setConfirmingReset(true);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/20 bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-background"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 12a8 8 0 1 0 2.3-5.6" />
                <path d="M4 4v4h4" />
              </svg>
              Restaurar datos de prueba
            </button>
          )}
        </div>
      </div>

      <div role="status" aria-live="polite">
        {resetMessage && (
          <p className="rounded-xl bg-background p-3 text-sm font-medium text-primary ring-1 ring-line">{resetMessage}</p>
        )}
      </div>

      <AdminKpiStrip orders={orders} products={products} leads={leads} />

      {/* Pestañas */}
      <div>
        <div
          role="tablist"
          aria-label="Secciones del panel"
          className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0"
        >
          {tabs.map((tab) => {
            const selected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[tab.id] = element;
                }}
                id={tabId(tab.id)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId(tab.id)}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(tab.id)}
                onKeyDown={handleTabKeyDown}
                className={`-mb-px inline-flex h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4 ${
                  selected
                    ? 'border-accent text-primary'
                    : 'border-transparent text-muted hover:border-line hover:text-primary'
                }`}
              >
                {tab.label}
                {tab.extra}
                {tab.srExtra && <span className="sr-only">{tab.srExtra}</span>}
              </button>
            );
          })}
        </div>

        <div
          id={panelId(activeTab)}
          role="tabpanel"
          aria-labelledby={tabId(activeTab)}
          tabIndex={0}
          className="pt-5 focus-visible:outline-offset-4"
        >
          {activeTab === 'orders' && <OrdersTab orders={orders} />}
          {activeTab === 'inventory' && <InventoryTab products={products} />}
          {activeTab === 'leads' && <B2BLeadsTab leads={leads} />}
          {activeTab === 'dian' && <RoadmapDianTab orders={orders} />}
          {activeTab === 'accounting' && <RoadmapAccountingTab orders={orders} products={products} />}
        </div>
      </div>
    </div>
  );
}

function PhaseTag() {
  return (
    <span className="rounded-full bg-warm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent" aria-hidden="true">
      Fase 2
    </span>
  );
}
