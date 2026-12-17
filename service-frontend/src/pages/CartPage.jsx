import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { productsApi, settingsApi } from '../services/api';
import { getStockNumber } from '../utils/productHelpers';
import { Button } from '../components/ui/Button';
import { Section } from '../components/ui/Section';

export function CartPage() {
  const { items, count, subtotal, updateQty, removeFromCart } = useCart();
  const [settings, setSettings] = useState(null);
  const [freshProducts, setFreshProducts] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([settingsApi.getSettings(), productsApi.getProducts()]).then(([s, prods]) => {
      if (!active) return;
      setSettings(s);
      setFreshProducts(prods);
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
    return items.map((item) => {
      const key = String(item.product_id || item.id);
      const availableStock = stockById
        ? stockById.has(key)
          ? stockById.get(key)
          : 0
        : typeof item.stock === 'number'
          ? item.stock
          : 99;
      const isOutOfStock = availableStock <= 0;
      const exceedsStock = availableStock > 0 && item.qty > availableStock;
      const atMax = availableStock > 0 && item.qty >= availableStock;
      return {
        ...item,
        availableStock,
        isOutOfStock,
        exceedsStock,
        atMax,
      };
    });
  }, [items, stockById]);

  const hasStockIssue = enrichedItems.some((it) => it.isOutOfStock || it.exceedsStock);

  const isFreeShipping =
    settings && settings.free_shipping_above > 0 && subtotal >= settings.free_shipping_above;
  const shippingCharge = settings ? (isFreeShipping ? 0 : settings.shipping_charge) : null;
  const total = shippingCharge !== null ? subtotal + shippingCharge : subtotal;

  return (
    <Section
      eyebrow="Shopping Cart"
      title={`Your Cart (${count})`}
      subtitle="Review your spare parts before guest checkout."
    >
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-base font-bold text-slate-800">Your cart is empty</p>
          <p className="mt-1 text-sm text-slate-500">
            Browse genuine AC, washing machine, and refrigerator spare parts.
          </p>
          <div className="mt-5 flex justify-center">
            <Button to="/spare-parts" variant="primary">
              Shop Spare Parts
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {enrichedItems.map((item) => {
              const hasWarning = item.isOutOfStock || item.exceedsStock;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border bg-white p-4 space-y-3 ${
                    hasWarning ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      {item.sku && <p className="text-xs font-bold text-sky-700">{item.sku}</p>}
                      <h2 className="text-base font-bold text-slate-900 break-words">
                        {item.name}
                      </h2>
                      <p className="text-sm font-semibold text-slate-700">₹{item.price} each</p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="flex flex-col items-center gap-1">
                        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, item.qty - 1, item.availableStock)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-8 text-center text-sm font-bold">{item.qty}</span>
                          <button
                            type="button"
                            disabled={item.isOutOfStock || item.atMax}
                            aria-disabled={item.isOutOfStock || item.atMax}
                            onClick={() => updateQty(item.id, item.qty + 1, item.availableStock)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        {item.atMax && !item.isOutOfStock && (
                          <span className="text-[11px] font-bold text-amber-700">
                            Max available
                          </span>
                        )}
                      </div>

                      <span className="w-20 text-right text-base font-extrabold text-slate-900">
                        ₹{item.price * item.qty}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {hasWarning && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                        {item.isOutOfStock
                          ? 'This item is now out of stock. Please remove it to proceed.'
                          : `Only ${item.availableStock} left in stock. Reduce quantity to ${item.availableStock}.`}
                      </span>
                      {item.exceedsStock && (
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.id, item.availableStock, item.availableStock)
                          }
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          Set to {item.availableStock}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <h2 className="text-lg font-extrabold text-slate-900">Order Summary</h2>
            <div className="space-y-2.5 border-b border-slate-100 pb-4 text-sm">
              <div className="flex justify-between text-slate-700">
                <span>Subtotal</span>
                <span className="font-bold">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Shipping charge</span>
                {shippingCharge === null ? (
                  <span className="text-slate-400">Calculating...</span>
                ) : isFreeShipping ? (
                  <span className="font-bold text-emerald-600">Free shipping</span>
                ) : (
                  <span className="font-bold">₹{shippingCharge}</span>
                )}
              </div>
              {settings && settings.free_shipping_above > 0 && !isFreeShipping && (
                <p className="text-xs text-sky-700">
                  Add ₹{settings.free_shipping_above - subtotal} more for free shipping!
                </p>
              )}
            </div>

            <div className="flex justify-between text-lg font-extrabold text-slate-900">
              <span>Total</span>
              <span>₹{total}</span>
            </div>

            {hasStockIssue && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                Fix the out-of-stock or quantity warnings on your cart items before checkout.
              </div>
            )}

            {hasStockIssue ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-200 px-6 py-3 text-base font-semibold text-slate-500 cursor-not-allowed"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <Button to="/checkout" variant="heat" size="lg" className="w-full">
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </Section>
  );
}
