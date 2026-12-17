import { useEffect, useState } from 'react';
import { Save, Truck } from 'lucide-react';
import { adminSettingsApi, getApiErrorMessage } from '../api';
import { FormSkeleton } from '../components/Skeletons';
import { useToast } from '../components/toastStore';

export function SettingsPage() {
  const toast = useToast();
  const [shippingCharge, setShippingCharge] = useState('0');
  const [freeShippingAbove, setFreeShippingAbove] = useState('0');
  const [previewOrderAmount, setPreviewOrderAmount] = useState(700);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminSettingsApi
      .get()
      .then((data) => {
        if (!active) return;
        setShippingCharge(String(data.shipping_charge ?? 0));
        setFreeShippingAbove(String(data.free_shipping_above ?? 0));
      })
      .catch((err) => {
        if (!active) return;
        const msg = getApiErrorMessage(err, 'Failed to load shipping settings.');
        setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const parsedCharge = Number(shippingCharge);
  const parsedFreeAbove = Number(freeShippingAbove);
  const validCharge = Number.isFinite(parsedCharge) && parsedCharge >= 0 ? parsedCharge : 0;
  const validFreeAbove =
    Number.isFinite(parsedFreeAbove) && parsedFreeAbove >= 0 ? parsedFreeAbove : 0;

  const sampleSubtotal = Number.isFinite(Number(previewOrderAmount)) && Number(previewOrderAmount) >= 0
    ? Number(previewOrderAmount)
    : 0;
  const isFree = validFreeAbove > 0 && sampleSubtotal >= validFreeAbove;
  const previewShipping = isFree ? 0 : validCharge;
  const previewTotal = sampleSubtotal + previewShipping;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (shippingCharge === '' || !Number.isFinite(parsedCharge) || parsedCharge < 0) {
      setError('Shipping charge must be 0 or higher.');
      return;
    }
    if (freeShippingAbove === '' || !Number.isFinite(parsedFreeAbove) || parsedFreeAbove < 0) {
      setError('Free shipping threshold must be 0 or higher.');
      return;
    }

    setSaving(true);
    try {
      const updated = await adminSettingsApi.update({
        shipping_charge: parsedCharge,
        free_shipping_above: parsedFreeAbove,
      });
      setShippingCharge(String(updated.shipping_charge));
      setFreeShippingAbove(String(updated.free_shipping_above));
      toast.success('Shipping settings saved');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to update shipping settings.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          Shipping Settings
        </h1>
        <p className="text-sm text-slate-500">
          Configure spare parts delivery charges and free shipping threshold
        </p>
      </div>

      {loading ? (
        <FormSkeleton />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="shipping-charge"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Shipping charge (Rs)
            </label>
            <input
              id="shipping-charge"
              type="number"
              min="0"
              step="any"
              value={shippingCharge}
              onChange={(e) => setShippingCharge(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="free-shipping-above"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Free shipping above (Rs, 0 = no free shipping)
            </label>
            <input
              id="free-shipping-above"
              type="number"
              min="0"
              step="any"
              value={freeShippingAbove}
              onChange={(e) => setFreeShippingAbove(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-800 uppercase">
                <Truck className="h-4 w-4 text-sky-600" />
                Live Preview
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <label htmlFor="preview-order-amt" className="font-semibold text-slate-600">
                  Test order (Rs):
                </label>
                <input
                  id="preview-order-amt"
                  type="number"
                  min="0"
                  value={previewOrderAmount}
                  onChange={(e) => setPreviewOrderAmount(e.target.value)}
                  className="h-8 w-24 rounded-lg border border-sky-200 bg-white px-2 text-xs font-bold text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <p className="text-sm font-extrabold text-slate-900">
              Order Rs {sampleSubtotal} → shipping Rs {previewShipping} → total Rs {previewTotal}
            </p>

            {validFreeAbove > 0 ? (
              <p className="text-xs text-slate-600">
                Orders of Rs {validFreeAbove} or above qualify for free shipping (shipping Rs 0).
              </p>
            ) : (
              <p className="text-xs text-slate-600">
                Free shipping is disabled (flat shipping Rs {validCharge} applies to all orders).
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 text-sm font-bold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
