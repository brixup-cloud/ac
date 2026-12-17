import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { INDIAN_STATES } from '../data/services';
import { useCart } from '../hooks/useCart';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { ordersApi, productsApi, settingsApi } from '../services/api';
import { readSavedCustomer, saveCustomerInfo } from '../utils/customerStorage';
import { getStockNumber } from '../utils/productHelpers';
import { Button } from '../components/ui/Button';
import { Section } from '../components/ui/Section';

export function CheckoutPage() {
  const { items, subtotal, updateQty, removeFromCart, clearCart } = useCart();
  const reducedMotion = useReducedMotionPref();
  const saved = readSavedCustomer();

  const [settings, setSettings] = useState(null);
  const [freshProducts, setFreshProducts] = useState(null);
  const [loadingStock, setLoadingStock] = useState(true);

  const [name, setName] = useState(saved.name || '');
  const [phone, setPhone] = useState(saved.phone || '');
  const [address, setAddress] = useState(saved.address || '');
  const [pincode, setPincode] = useState(saved.pincode || '');
  const [state, setState] = useState(saved.state || 'Tamil Nadu');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);

  const refreshProducts = useCallback(() => {
    setLoadingStock(true);
    return productsApi
      .getProducts()
      .then((prods) => {
        setFreshProducts(prods);
        return prods;
      })
      .finally(() => {
        setLoadingStock(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([settingsApi.getSettings(), productsApi.getProducts()]).then(([s, prods]) => {
      if (!active) return;
      setSettings(s);
      setFreshProducts(prods);
      setLoadingStock(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const stockById = useMemo(() => {
    if (!freshProducts) return null;
    const map = new Map();
    for (const p of freshProducts) {
      map.set(String(p.id), getStockNumber(p));
    }
    return map;
  }, [freshProducts]);

  const enrichedItems = useMemo(() => {
    return items.map((it) => {
      const key = String(it.product_id || it.id);
      const availableStock = stockById
        ? stockById.has(key)
          ? stockById.get(key)
          : 0
        : typeof it.stock === 'number'
          ? it.stock
          : 99;
      const isOutOfStock = availableStock <= 0;
      const exceedsStock = availableStock > 0 && it.qty > availableStock;
      return {
        ...it,
        availableStock,
        isOutOfStock,
        exceedsStock,
      };
    });
  }, [items, stockById]);

  const hasStockIssue = enrichedItems.some((it) => it.isOutOfStock || it.exceedsStock);

  const isFreeShipping =
    settings && settings.free_shipping_above > 0 && subtotal >= settings.free_shipping_above;
  const shippingCharge = settings ? (isFreeShipping ? 0 : settings.shipping_charge) : null;
  const total = shippingCharge !== null ? subtotal + shippingCharge : subtotal;

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Please enter your full name.';
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) {
      next.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!address.trim() || address.trim().length < 8) {
      next.address = 'Please enter your complete delivery address.';
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      next.pincode = 'Enter an exact 6-digit pincode.';
    }
    if (!state) next.state = 'Please select your state.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (hasStockIssue) {
      setSubmitError('Please resolve the stock warning on your cart items before placing your order.');
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    try {
      const cleanPhone = phone.replace(/\D/g, '');
      const payload = {
        customer_name: name.trim(),
        phone: cleanPhone,
        address: address.trim(),
        pincode: pincode.trim(),
        state,
        ...(email.trim() ? { email: email.trim() } : {}),
        items: items.map((it) => ({
          product_id: it.product_id || it.id,
          quantity: it.qty,
        })),
      };

      const res = await ordersApi.createOrder(payload);

      saveCustomerInfo({
        name: name.trim(),
        phone: cleanPhone,
        address: address.trim(),
        pincode: pincode.trim(),
        state,
      });

      setOrderResult({
        id: res.orderId || res.id || res.order_id,
        customer_name: name.trim(),
        phone: cleanPhone,
        address: address.trim(),
        pincode: pincode.trim(),
        state,
        subtotal: res.subtotal ?? subtotal,
        shipping_charge: res.shipping_charge ?? shippingCharge ?? 0,
        total: res.total ?? total,
      });
      clearCart();
    } catch (err) {
      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;
      if (status === 400 && serverMessage) {
        setSubmitError(serverMessage);
        await refreshProducts();
      } else if (serverMessage) {
        setSubmitError(serverMessage);
      } else {
        setSubmitError(`Order submission failed. Please call ${SITE_CONFIG.phoneDisplay}.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (orderResult) {
    const waText = encodeURIComponent(
      `Hi ${SITE_CONFIG.fullBrandName}, please confirm my spare parts order:\n` +
        `Order ID: ${orderResult.id}\n` +
        `Name: ${orderResult.customer_name}\n` +
        `Phone: ${orderResult.phone}\n` +
        `Address: ${orderResult.address}, ${orderResult.state} - ${orderResult.pincode}\n` +
        `Total: ₹${orderResult.total} (COD)`
    );
    const waUrl = `${SITE_CONFIG.whatsappUrl}?text=${waText}`;

    return (
      <Section eyebrow="Order Placed" title="Thank You for Your Order">
        <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-lg sm:p-8">
          <motion.div
            initial={reducedMotion ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"
          >
            <CheckCircle2 className="h-10 w-10" />
          </motion.div>

          <p className="mt-4 text-xs font-bold tracking-widest text-emerald-700 uppercase">
            Order ID: #{orderResult.id}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Order Confirmed (COD)</h2>
          <p className="mt-2 text-sm text-slate-600">
            Delivering to {orderResult.address}, {orderResult.state} – {orderResult.pincode}
          </p>
          <p className="mt-2 text-base font-extrabold text-slate-900">
            Total Payable: ₹{orderResult.total}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              variant="primary"
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Confirm on WhatsApp
            </Button>
            <Button to="/my-orders" variant="outline">
              View my orders
            </Button>
          </div>
        </div>
      </Section>
    );
  }

  if (items.length === 0) {
    return (
      <Section eyebrow="Checkout" title="Your Cart is Empty">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">Add spare parts to your cart before checking out.</p>
          <div className="mt-4 flex justify-center">
            <Button to="/spare-parts" variant="primary">
              Browse Spare Parts
            </Button>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <Section
      eyebrow="Guest Checkout"
      title="Delivery Details & Payment"
      subtitle="Delivering genuine spare parts anywhere in India — no account required."
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 lg:col-span-7"
        >
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
            >
              {submitError}
            </div>
          )}

          {hasStockIssue && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900"
            >
              One or more items in your cart exceed current stock or are out of stock. Update or
              remove them in Order Summary before placing your order.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className="mb-1.5 block text-sm font-bold text-slate-800">
                Full Name *
              </label>
              <input
                id="co-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Receiver name"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
              />
              {errors.name && <p className="mt-1 text-xs font-semibold text-rose-600">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="co-phone" className="mb-1.5 block text-sm font-bold text-slate-800">
                Mobile Number *
              </label>
              <input
                id="co-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
              />
              {errors.phone && <p className="mt-1 text-xs font-semibold text-rose-600">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="co-address" className="mb-1.5 block text-sm font-bold text-slate-800">
              Full Delivery Address *
            </label>
            <textarea
              id="co-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House/Flat No, Street, Area, Landmark, City"
              className="w-full rounded-xl border border-slate-300 p-3.5 text-base"
            />
            {errors.address && (
              <p className="mt-1 text-xs font-semibold text-rose-600">{errors.address}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-pincode" className="mb-1.5 block text-sm font-bold text-slate-800">
                Pincode *
              </label>
              <input
                id="co-pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit pincode"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
              />
              {errors.pincode && (
                <p className="mt-1 text-xs font-semibold text-rose-600">{errors.pincode}</p>
              )}
            </div>

            <div>
              <label htmlFor="co-state" className="mb-1.5 block text-sm font-bold text-slate-800">
                State / UT *
              </label>
              <select
                id="co-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {errors.state && (
                <p className="mt-1 text-xs font-semibold text-rose-600">{errors.state}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="co-email" className="mb-1.5 block text-sm font-bold text-slate-800">
              Email (Optional)
            </label>
            <input
              id="co-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="For invoice copy (optional)"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
            />
            {errors.email && <p className="mt-1 text-xs font-semibold text-rose-600">{errors.email}</p>}
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
            <p className="text-xs font-bold tracking-wider text-sky-900 uppercase">Payment Method</p>
            <label className="mt-2 flex items-center gap-3 text-sm font-bold text-slate-900">
              <input type="radio" name="payment" defaultChecked className="h-4 w-4 accent-sky-600" />
              <Truck className="h-4 w-4 text-sky-600" />
              <span>Cash on Delivery (COD)</span>
            </label>
          </div>

          <Button
            type="submit"
            variant="heat"
            size="lg"
            disabled={submitting || loadingStock || hasStockIssue}
            className="min-h-[52px] w-full text-base"
          >
            {submitting
              ? 'Placing Order...'
              : loadingStock
                ? 'Checking Stock...'
                : 'Place Order (Cash on Delivery)'}
          </Button>
        </form>

        {/* Order Summary */}
        <aside className="h-fit space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {enrichedItems.map((it) => {
              const hasWarning = it.isOutOfStock || it.exceedsStock;
              return (
                <li key={it.id} className="space-y-2 py-2.5">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-700">
                      {it.name} <span className="font-bold">× {it.qty}</span>
                    </span>
                    <span className="shrink-0 font-bold text-slate-900">₹{it.price * it.qty}</span>
                  </div>

                  {hasWarning && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                        {it.isOutOfStock
                          ? 'Out of stock'
                          : `Only ${it.availableStock} left in stock`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {it.exceedsStock && (
                          <button
                            type="button"
                            onClick={() => updateQty(it.id, it.availableStock, it.availableStock)}
                            className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Set to {it.availableStock}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFromCart(it.id)}
                          aria-label={`Remove ${it.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-700">
              <span>Subtotal</span>
              <span className="font-bold">₹{subtotal}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Shipping charge</span>
              {shippingCharge === null ? (
                <span className="text-slate-400">Loading...</span>
              ) : isFreeShipping ? (
                <span className="font-bold text-emerald-600">Free shipping</span>
              ) : (
                <span className="font-bold">₹{shippingCharge}</span>
              )}
            </div>
          </div>

          <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-extrabold text-slate-900">
            <span>Total</span>
            <span>₹{total}</span>
          </div>

          <p className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Final order totals are verified and calculated by the server on submission.
          </p>
        </aside>
      </div>
    </Section>
  );
}
