import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import {
  STORAGE_KEYS,
  catalogRepository,
  clearCart,
  getCartItems,
  isRepositoryError,
  onStorageUpdated,
  orderRepository,
  updateCartItemQuantity,
  userRepository,
} from '../../../services';
import { NeighborhoodField, TextAreaField, TextField } from '../../../shared/components/FormFields';
import { BUTTON_PRIMARY } from '../../../shared/components/formStyles';
import {
  COMMERCE_RULES,
  SERVICE_NEIGHBORHOODS,
  resolveNeighborhood,
  splitNeighborhood,
} from '../../../shared/constants/brand';
import type {
  CartItem,
  CheckoutMode,
  Order,
  PaymentMethod,
  Product,
  UserProfile,
} from '../../../shared/types/domain';
import { formatCop } from '../../../shared/utils/format';
import {
  VALIDATION_MESSAGES,
  isValidColombianMobile,
  isValidEmail,
  normalizeMobile,
} from '../../../shared/utils/validation';
import { buildCartSnapshot } from '../utils/cartLines';
import CartSummary from './CartSummary';
import CheckoutModeCompare from './CheckoutModeCompare';
import OrderConfirmation from './OrderConfirmation';
import PaymentMethodSelector from './PaymentMethodSelector';

type FieldKey = 'name' | 'phone' | 'email' | 'neighborhood' | 'address';

interface DeliveryForm {
  name: string;
  phone: string;
  email: string;
  neighborhoodOption: string;
  neighborhoodOther: string;
  address: string;
  notes: string;
}

const EMPTY_FORM: DeliveryForm = {
  name: '',
  phone: '',
  email: '',
  neighborhoodOption: SERVICE_NEIGHBORHOODS[0],
  neighborhoodOther: '',
  address: '',
  notes: '',
};

const FIELD_ORDER: readonly FieldKey[] = ['name', 'phone', 'email', 'neighborhood', 'address'];

/** Prellena con el perfil sin pisar lo que el usuario ya escribió. */
function prefillFromUser(form: DeliveryForm, user: UserProfile): DeliveryForm {
  const keepNeighborhood =
    form.neighborhoodOption !== SERVICE_NEIGHBORHOODS[0] || form.neighborhoodOther !== '';
  const neighborhood = splitNeighborhood(user.neighborhood);
  return {
    ...form,
    name: form.name || user.name,
    phone: form.phone || user.phone,
    email: user.email,
    neighborhoodOption: keepNeighborhood ? form.neighborhoodOption : neighborhood.option,
    neighborhoodOther: keepNeighborhood ? form.neighborhoodOther : neighborhood.other,
  };
}

/** Isla principal de /checkout: carrito, modalidad, entrega, pago simulado y confirmación. */
export default function CheckoutFlow() {
  const uid = useId();
  const formId = `${uid}-form`;
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);

  const [mode, setMode] = useState<CheckoutMode>('guest');
  const modeTouched = useRef(false);
  const [form, setForm] = useState<DeliveryForm>(EMPTY_FORM);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Nequi');
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const prefilledUserId = useRef<string | null>(null);

  // Sincroniza catálogo, carrito y sesión con localStorage (esta pestaña y otras).
  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        const list = await catalogRepository.listProducts({ includeInactive: true });
        if (active) {
          setProducts(list);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      }
    };
    const loadCart = () => setCartItems(getCartItems());
    const loadUser = async () => {
      const user = await userRepository.getCurrentUser();
      if (!active) return;
      setCurrentUser(user);
      setUserLoaded(true);
    };

    void loadProducts();
    loadCart();
    void loadUser();

    const unsubscribe = onStorageUpdated(({ key }) => {
      if (key === STORAGE_KEYS.products) void loadProducts();
      if (key === STORAGE_KEYS.cart) loadCart();
      if (key === STORAGE_KEYS.users || key === STORAGE_KEYS.currentUserId) void loadUser();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Con sesión activa: modalidad registrada por defecto (si no se eligió otra) y datos prellenados.
  useEffect(() => {
    if (!currentUser) {
      prefilledUserId.current = null;
      return;
    }
    if (!modeTouched.current) setMode('registered');
    if (prefilledUserId.current !== currentUser.id) {
      prefilledUserId.current = currentUser.id;
      setForm((previous) => prefillFromUser(previous, currentUser));
    }
  }, [currentUser]);

  const snapshot = buildCartSnapshot(products ?? [], cartItems);
  const totalCop = snapshot.subtotalCop > 0 ? snapshot.subtotalCop + COMMERCE_RULES.deliveryFeeCop : 0;
  const lockedEmail = mode === 'registered' && currentUser !== null;

  const updateField = <K extends keyof DeliveryForm>(key: K, value: DeliveryForm[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleModeChange = (next: CheckoutMode) => {
    modeTouched.current = true;
    setMode(next);
    setSubmitError(null);
    setErrors((previous) => ({ ...previous, email: undefined }));
  };

  const fieldId = (field: string) => `${uid}-${field}`;

  const validate = (): Partial<Record<FieldKey, string>> => {
    const next: Partial<Record<FieldKey, string>> = {};
    if (form.name.trim().length < 3) next.name = VALIDATION_MESSAGES.name;
    if (!isValidColombianMobile(form.phone)) next.phone = VALIDATION_MESSAGES.mobile;
    const email = form.email.trim();
    if (mode === 'registered' ? !isValidEmail(email) : email !== '' && !isValidEmail(email)) {
      next.email = VALIDATION_MESSAGES.email;
    }
    if (!resolveNeighborhood(form.neighborhoodOption, form.neighborhoodOther)) {
      next.neighborhood = VALIDATION_MESSAGES.neighborhoodOther;
    }
    if (form.address.trim().length < 6) next.address = VALIDATION_MESSAGES.address;
    return next;
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (snapshot.hasIssues) {
      setSubmitError('Revisa tu carrito: hay productos sin stock suficiente o no disponibles.');
      return;
    }
    if (mode === 'registered' && !currentUser) {
      setSubmitError('Para comprar con cuenta, crea tu cuenta simulada o inicia sesión arriba. También puedes cambiar a compra como invitado.');
      return;
    }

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
      const order = await orderRepository.createOrder({
        checkoutMode: mode,
        customerName: form.name.trim(),
        customerPhone: normalizeMobile(form.phone),
        customerEmail: lockedEmail ? currentUser.email : form.email.trim() || undefined,
        neighborhood: resolveNeighborhood(form.neighborhoodOption, form.neighborhoodOther),
        address: form.address.trim(),
        paymentMethod,
        items: snapshot.lines.map((line) => line.item),
        notes: form.notes.trim() || undefined,
      });
      clearCart();
      setConfirmedOrder(order);
    } catch (error) {
      if (isRepositoryError(error, 'INSUFFICIENT_STOCK')) {
        const productId = typeof error.details?.productId === 'string' ? error.details.productId : null;
        const available = typeof error.details?.available === 'number' ? error.details.available : null;
        if (productId && available !== null) updateCartItemQuantity(productId, available, available);
        setSubmitError(
          available !== null && available > 0
            ? `${error.message} Quedan ${available} unidades; ajustamos tu carrito para que puedas confirmar.`
            : `${error.message} Lo retiramos de tu carrito.`,
        );
      } else if (isRepositoryError(error, 'VALIDATION')) {
        setSubmitError(`Revisa los datos del pedido: ${error.message}`);
      } else if (isRepositoryError(error, 'NOT_FOUND')) {
        setSubmitError('Uno de los productos ya no está disponible. Elimínalo del carrito para continuar.');
      } else if (isRepositoryError(error)) {
        setSubmitError(error.message);
      } else {
        setSubmitError('No pudimos registrar el pedido. Intenta de nuevo en unos segundos.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return <OrderConfirmation order={confirmedOrder} products={products ?? []} />;
  }

  if (loadError) {
    return (
      <p className="rounded-2xl bg-warm p-5 text-sm text-accent ring-1 ring-accent/15">
        No pudimos leer el catálogo en este navegador. Recarga la página o verifica que el
        almacenamiento local esté habilitado.
      </p>
    );
  }

  if (products === null) {
    return (
      <div className="grid animate-pulse gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]" aria-busy="true">
        <span className="sr-only" role="status">
          Cargando tu carrito…
        </span>
        <div className="h-96 rounded-3xl bg-surface shadow-card" />
        <div className="h-72 rounded-3xl bg-surface shadow-card" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <CartSummary products={products} items={cartItems} />
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <aside className="lg:sticky lg:top-24 lg:order-2" aria-label="Resumen del pedido">
        <CartSummary products={products} items={cartItems} />
      </aside>

      <div className="space-y-6 lg:order-1">
        <CheckoutModeCompare
          mode={mode}
          onModeChange={handleModeChange}
          subtotalCop={snapshot.subtotalCop}
          currentUser={currentUser}
          userLoaded={userLoaded}
          prefill={{
            name: form.name,
            email: form.email,
            phone: form.phone,
            neighborhood: resolveNeighborhood(form.neighborhoodOption, form.neighborhoodOther),
          }}
          onAuthenticated={(user) => {
            setCurrentUser(user);
            setSubmitError(null);
          }}
        />

        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-6">
          <section
            aria-labelledby={`${uid}-delivery`}
            className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6"
          >
            <h2 id={`${uid}-delivery`} className="text-lg font-bold">
              Datos de entrega
            </h2>
            <p className="mt-1 text-sm text-muted">Entregamos en Medellín. Te contactamos por WhatsApp para coordinar.</p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <TextField
                id={fieldId('name')}
                label="Nombre completo"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                autoComplete="name"
                required
                error={errors.name}
                className="sm:col-span-2"
              />
              <TextField
                id={fieldId('phone')}
                label="Teléfono / WhatsApp"
                type="tel"
                inputMode="tel"
                placeholder="300 123 4567"
                value={form.phone}
                onChange={(event) => updateField('phone', event.target.value)}
                autoComplete="tel"
                required
                error={errors.phone}
              />
              <TextField
                id={fieldId('email')}
                label="Correo electrónico"
                type="email"
                inputMode="email"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                autoComplete="email"
                readOnly={lockedEmail}
                required={mode === 'registered'}
                optional={mode === 'guest'}
                hint={
                  lockedEmail
                    ? 'Correo de tu cuenta: aquí se acreditan los puntos.'
                    : mode === 'registered'
                      ? 'Obligatorio para comprar con cuenta.'
                      : 'Opcional: te enviaríamos el resumen del pedido.'
                }
                error={errors.email}
              />
              <NeighborhoodField
                id={fieldId('neighborhood')}
                option={form.neighborhoodOption}
                other={form.neighborhoodOther}
                onOptionChange={(value) => updateField('neighborhoodOption', value)}
                onOtherChange={(value) => updateField('neighborhoodOther', value)}
                error={errors.neighborhood}
                className="sm:col-span-2"
              />
              <TextField
                id={fieldId('address')}
                label="Dirección de entrega"
                value={form.address}
                onChange={(event) => updateField('address', event.target.value)}
                autoComplete="street-address"
                placeholder="Calle, carrera, número, apto o punto de referencia"
                required
                error={errors.address}
                className="sm:col-span-2"
              />
              <TextAreaField
                id={fieldId('notes')}
                label="Notas para la entrega"
                optional
                value={form.notes}
                onChange={(event) => updateField('notes', event.target.value)}
                placeholder="Ej. timbre dañado, llamar al llegar, recoger en punto aliado…"
                maxLength={300}
                className="sm:col-span-2"
              />
            </div>
          </section>

          <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} totalCop={totalCop} />

          <div className="rounded-3xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
            <div role="alert" aria-live="assertive">
              {submitError && (
                <p className="mb-4 rounded-xl bg-warm p-3 text-sm font-medium text-accent ring-1 ring-accent/20">
                  {submitError}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-muted">Total estimado</p>
                <p className="text-2xl font-extrabold tabular-nums text-primary">{formatCop(totalCop)}</p>
              </div>
              <button
                type="submit"
                disabled={submitting || snapshot.subtotalCop === 0}
                className={`${BUTTON_PRIMARY} sm:min-w-64`}
              >
                {submitting ? 'Registrando pedido…' : 'Confirmar pedido simulado'}
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Simulación de pedido · Sin cobro real (MVP). Al confirmar descontamos el stock de la demo
              y vaciamos tu carrito.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
