import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  calculateCartTotals,
  formatCurrency,
  FREE_SHIPPING_THRESHOLD,
  generateOrderReference,
  resolveGarment,
  resolveSwatch,
  validateCheckoutForm,
  type CartItem,
  type CheckoutErrors,
  type CheckoutFormData,
} from '../utils/storeLogic';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

const INITIAL_FORM: CheckoutFormData = {
  fullName: '',
  email: '',
  address: '',
  city: '',
  postalCode: '',
};

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [form, setForm] = useState<CheckoutFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<{
    reference: string;
    total: number;
    email: string;
    itemCount: number;
  } | null>(null);

  const totals = calculateCartTotals(items);

  // Reset step to bag when drawer closes after confirmation
  useEffect(() => {
    if (!open && step === 'confirmed') {
      setStep('bag');
      setForm(INITIAL_FORM);
      setErrors({});
    }
  }, [open, step]);

  // Close drawer with Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCheckoutForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const reference = generateOrderReference();
    setConfirmedOrder({
      reference,
      total: totals.total,
      email: form.email.trim(),
      itemCount: totals.itemCount,
    });
    setErrors({});
    onClearCart();
    setStep('confirmed');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-[#141413]/45"
          />

          {/* Slide-over Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[440px] h-full bg-canvas border-l border-hairline flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-6 h-16 border-b border-hairline flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                {step === 'checkout' && (
                  <button
                    type="button"
                    onClick={() => setStep('bag')}
                    aria-label="Back to shopping bag"
                    className="p-1 text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <h2 className="font-display text-2xl font-medium text-ink">
                  {step === 'bag' && `Shopping Bag (${totals.itemCount})`}
                  {step === 'checkout' && 'Courier Details'}
                  {step === 'confirmed' && 'Order Confirmed'}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping bag"
                className="w-9 h-9 flex items-center justify-center text-ink-muted hover:text-ink transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Complimentary Shipping Progress Bar (Bag step only) */}
            {step === 'bag' && items.length > 0 && (
              <div className="px-6 py-3.5 bg-surface border-b border-hairline shrink-0">
                <p className="text-xs text-ink mb-2 tabular-nums">
                  {totals.qualifiesForFreeShipping
                    ? 'Complimentary express courier delivery unlocked.'
                    : `Add ${formatCurrency(totals.amountToFreeShipping)} more for complimentary delivery (${formatCurrency(FREE_SHIPPING_THRESHOLD)} threshold).`}
                </p>
                <div className="w-full h-[2px] bg-[rgba(20,20,19,0.12)] overflow-hidden">
                  <div
                    className="h-full bg-ink transition-[width] duration-300"
                    style={{ width: `${totals.freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {step === 'bag' && (
                <>
                  {items.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-16">
                      <p className="font-display text-2xl text-ink mb-2">Your bag is empty</p>
                      <p className="text-sm text-ink-muted max-w-[260px] mb-6 leading-relaxed">
                        Explore the 3D atelier to inspect fabric weaves, dyes, and tailored outerwear silhouettes.
                      </p>
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 bg-ink text-canvas text-xs font-medium hover:bg-[#2a2927] transition-colors cursor-pointer"
                      >
                        Return to Atelier
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-hairline -my-4">
                      {items.map((item) => {
                        const garment = resolveGarment(item.garmentId);
                        const swatch = resolveSwatch(item.colorId);

                        return (
                          <li key={item.key} className="py-5 flex gap-4">
                            <div className="w-20 h-26 bg-surface shrink-0 overflow-hidden relative">
                              <img
                                src={garment.imageUrl}
                                alt={garment.imageAlt}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <span
                                className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full border border-white"
                                style={{ backgroundColor: swatch.hex }}
                                title={swatch.name}
                              />
                            </div>

                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="font-display text-lg font-medium text-ink leading-tight">
                                    {garment.name}
                                  </h3>
                                  <span className="text-sm font-medium text-ink tabular-nums shrink-0">
                                    {formatCurrency(item.unitPrice * item.quantity)}
                                  </span>
                                </div>
                                <p className="text-xs text-ink-muted mt-1">
                                  <span>{swatch.name}</span>
                                  <span className="mx-1.5 text-ink-subtle" aria-hidden="true">·</span>
                                  <span>Size {item.size}</span>
                                </p>
                              </div>

                              <div className="flex items-center justify-between pt-3">
                                <div className="inline-flex items-center border border-hairline">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(item.key, -1)}
                                    aria-label={`Decrease quantity of ${garment.name}`}
                                    className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                  <span
                                    aria-label={`Quantity ${item.quantity}`}
                                    className="w-8 text-center text-xs font-medium text-ink tabular-nums"
                                  >
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(item.key, 1)}
                                    aria-label={`Increase quantity of ${garment.name}`}
                                    className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.key)}
                                  aria-label={`Remove ${garment.name} from bag`}
                                  className="inline-flex items-center gap-1 text-xs text-ink-subtle hover:text-ink transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              )}

              {step === 'checkout' && (
                <form id="checkout-form" onSubmit={handleCheckoutSubmit} noValidate className="flex flex-col gap-5">
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Enter your delivery address to complete your reservation. Payment is settled upon atelier dispatch confirmation.
                  </p>

                  <div>
                    <label htmlFor="checkout-name" className="block text-xs font-medium text-ink mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={form.fullName}
                      onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                      placeholder="Elena Rossi"
                      className="w-full h-10 px-3 text-sm bg-canvas border border-hairline focus:border-ink focus:outline-none text-ink"
                    />
                    {errors.fullName && (
                      <p role="alert" className="text-xs text-[#8C2D25] mt-1">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="checkout-email" className="block text-xs font-medium text-ink mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="elena@example.com"
                      className="w-full h-10 px-3 text-sm bg-canvas border border-hairline focus:border-ink focus:outline-none text-ink"
                    />
                    {errors.email && (
                      <p role="alert" className="text-xs text-[#8C2D25] mt-1">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="checkout-address" className="block text-xs font-medium text-ink mb-1.5">
                      Street Address
                    </label>
                    <input
                      id="checkout-address"
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                      placeholder="Via Montenapoleone 14"
                      className="w-full h-10 px-3 text-sm bg-canvas border border-hairline focus:border-ink focus:outline-none text-ink"
                    />
                    {errors.address && (
                      <p role="alert" className="text-xs text-[#8C2D25] mt-1">{errors.address}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="checkout-city" className="block text-xs font-medium text-ink mb-1.5">
                        City
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                        placeholder="Milan"
                        className="w-full h-10 px-3 text-sm bg-canvas border border-hairline focus:border-ink focus:outline-none text-ink"
                      />
                      {errors.city && (
                        <p role="alert" className="text-xs text-[#8C2D25] mt-1">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="checkout-postal" className="block text-xs font-medium text-ink mb-1.5">
                        Postal Code
                      </label>
                      <input
                        id="checkout-postal"
                        type="text"
                        value={form.postalCode}
                        onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
                        placeholder="20121"
                        className="w-full h-10 px-3 text-sm bg-canvas border border-hairline focus:border-ink focus:outline-none text-ink"
                      />
                      {errors.postalCode && (
                        <p role="alert" className="text-xs text-[#8C2D25] mt-1">{errors.postalCode}</p>
                      )}
                    </div>
                  </div>
                </form>
              )}

              {step === 'confirmed' && confirmedOrder && (
                <div className="h-full flex flex-col items-center justify-center text-center py-10">
                  <CheckCircle2 className="w-10 h-10 text-ink mb-4" aria-hidden="true" />
                  <p className="text-xs text-ink-muted mb-1 tabular-nums">
                    Order {confirmedOrder.reference}
                  </p>
                  <h3 className="font-display text-3xl font-medium text-ink mb-3">
                    Preparing your garment
                  </h3>
                  <p className="text-sm text-ink-muted max-w-[300px] leading-relaxed mb-6">
                    Confirmation has been sent to <span className="text-ink">{confirmedOrder.email}</span> for {confirmedOrder.itemCount} {confirmedOrder.itemCount === 1 ? 'piece' : 'pieces'} totaling{' '}
                    <span className="text-ink font-medium tabular-nums">
                      {formatCurrency(confirmedOrder.total)}
                    </span>.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-2.5 bg-ink text-canvas text-xs font-medium hover:bg-[#2a2927] transition-colors cursor-pointer"
                  >
                    Continue Exploring
                  </button>
                </div>
              )}
            </div>

            {/* Drawer Footer Totals + Primary Action */}
            {step !== 'confirmed' && items.length > 0 && (
              <div className="px-6 py-5 border-t border-hairline bg-canvas shrink-0">
                <div className="flex flex-col gap-2 text-sm mb-5">
                  <div className="flex items-center justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-ink">{formatCurrency(totals.subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-ink-muted">
                    <span>Express Courier</span>
                    <span className="tabular-nums text-ink">
                      {totals.shipping === 0 ? 'Complimentary' : formatCurrency(totals.shipping)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 mt-1 border-t border-hairline font-medium text-ink">
                    <span>Total</span>
                    <span className="tabular-nums">{formatCurrency(totals.total)}</span>
                  </div>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full h-12 bg-ink text-canvas text-sm font-medium tracking-[0.02em] hover:bg-[#2a2927] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="checkout-form"
                    className="w-full h-12 bg-ink text-canvas text-sm font-medium tracking-[0.02em] hover:bg-[#2a2927] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink tabular-nums"
                  >
                    Complete Order — {formatCurrency(totals.total)}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
