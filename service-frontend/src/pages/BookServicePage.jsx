import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  MessageCircle,
  Phone,
  Refrigerator,
  WashingMachine,
  Wind,
  Wrench,
} from 'lucide-react';
import { SITE_CONFIG } from '../config';
import { BOOKING_OPTIONS } from '../data/services';
import { useReducedMotionPref } from '../hooks/useReducedMotionPref';
import { bookingsApi } from '../services/api';
import { readSavedCustomer, saveCustomerInfo } from '../utils/customerStorage';
import { Button } from '../components/ui/Button';
import { Section } from '../components/ui/Section';

const APPLIANCE_CARDS = [
  { id: 'ac', label: 'AC', sub: 'Split / Window', Icon: Wind },
  { id: 'fridge', label: 'Fridge', sub: 'Single / Double Door', Icon: Refrigerator },
  { id: 'washing-machine', label: 'Washing Machine', sub: 'Front / Top Load', Icon: WashingMachine },
];

export function BookServicePage() {
  const [searchParams] = useSearchParams();
  const reducedMotion = useReducedMotionPref();
  const saved = readSavedCustomer();

  const paramApp = searchParams.get('appliance');
  const initialApp = ['ac', 'fridge', 'washing-machine'].includes(paramApp) ? paramApp : '';

  const [name, setName] = useState(saved.name || '');
  const [phone, setPhone] = useState(saved.phone || '');
  const [appliance, setAppliance] = useState(initialApp);
  const [brand, setBrand] = useState('');
  const [otherBrand, setOtherBrand] = useState('');
  const [problem, setProblem] = useState('');
  const [otherProblem, setOtherProblem] = useState('');
  const [address, setAddress] = useState(saved.address || '');
  const [pincode, setPincode] = useState(saved.pincode || '');

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);

  const currentOptions = BOOKING_OPTIONS[appliance] || { brands: [], problems: [] };

  const handleSelectAppliance = (id) => {
    setAppliance(id);
    setBrand('');
    setOtherBrand('');
    setProblem('');
    setOtherProblem('');
    setErrors((prev) => ({ ...prev, appliance: undefined, brand: undefined, problem: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Please enter your name.';
    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      next.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!appliance) next.appliance = 'Please select AC, Fridge, or Washing Machine.';

    if (!brand) {
      next.brand = 'Please select the appliance brand.';
    } else if (brand === 'Other' && !otherBrand.trim()) {
      next.otherBrand = 'Please type the brand name.';
    }

    if (!problem) {
      next.problem = 'Please select the issue you are facing.';
    } else if (problem === 'Other' && !otherProblem.trim()) {
      next.otherProblem = 'Please describe the problem briefly.';
    }

    if (!address.trim() || address.trim().length < 6) {
      next.address = 'Please enter your complete doorstep address.';
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      next.pincode = 'Enter an exact 6-digit pincode.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    const cleanPhone = phone.replace(/\D/g, '');
    const resolvedBrand = brand === 'Other' ? otherBrand.trim() : brand;
    const resolvedProblem = problem === 'Other' ? otherProblem.trim() : problem;
    const resolvedAppliance = BOOKING_OPTIONS[appliance]?.label || appliance;

    saveCustomerInfo({
      name: name.trim(),
      phone: cleanPhone,
      address: address.trim(),
      pincode: pincode.trim(),
    });

    setSubmitting(true);
    try {
      const result = await bookingsApi.createBooking({
        customer_name: name.trim(),
        phone: cleanPhone,
        appliance: resolvedAppliance,
        brand: resolvedBrand,
        problem: resolvedProblem,
        address: address.trim(),
        pincode: pincode.trim(),
      });
      setBookingResult({
        id: result.bookingId || result.id || result.booking_id || `BK-${Date.now().toString().slice(-4)}`,
        customer_name: name.trim(),
        phone: cleanPhone,
        appliance: resolvedAppliance,
        brand: resolvedBrand,
        problem: resolvedProblem,
        address: address.trim(),
        pincode: pincode.trim(),
      });
    } catch {
      setSubmitError(`Unable to submit right now. Please call ${SITE_CONFIG.phoneDisplay}.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (bookingResult) {
    const waMessage = encodeURIComponent(
      `Hi ${SITE_CONFIG.fullBrandName}, please confirm my service booking:\n` +
        `Booking ID: ${bookingResult.id}\n` +
        `Name: ${bookingResult.customer_name}\n` +
        `Phone: ${bookingResult.phone}\n` +
        `Appliance: ${bookingResult.brand} ${bookingResult.appliance}\n` +
        `Problem: ${bookingResult.problem}\n` +
        `Address: ${bookingResult.address} - ${bookingResult.pincode}`
    );
    const waUrl = `${SITE_CONFIG.whatsappUrl}?text=${waMessage}`;

    return (
      <Section eyebrow="Booking Received" title="Service Request Confirmed">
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
            Booking ID: {bookingResult.id}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
            We will call you shortly
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {bookingResult.brand} {bookingResult.appliance} — {bookingResult.problem}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {bookingResult.address}, {bookingResult.pincode}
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

  return (
    <Section
      eyebrow="Fast Doorstep Service"
      title="Book a Technician"
      subtitle="Fill out this quick form — no account or login required."
      headerRight={
        <Button href={SITE_CONFIG.phoneHref} variant="outline">
          <Phone className="h-4 w-4" />
          {SITE_CONFIG.phoneDisplay}
        </Button>
      }
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mx-auto max-w-2xl space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        {submitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {submitError}
          </div>
        )}

        {/* Name & Phone */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bs-name" className="mb-1.5 block text-sm font-bold text-slate-800">
              Your Name *
            </label>
            <input
              id="bs-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="Enter your full name"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
            />
            {errors.name && <p className="mt-1 text-xs font-semibold text-rose-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="bs-phone" className="mb-1.5 block text-sm font-bold text-slate-800">
              Mobile Number *
            </label>
            <input
              id="bs-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="10-digit mobile number"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
            />
            {errors.phone && (
              <p className="mt-1 text-xs font-semibold text-rose-600">{errors.phone}</p>
            )}
          </div>
        </div>

        {/* 3 Selectable Appliance Cards */}
        <div>
          <span className="mb-2 block text-sm font-bold text-slate-800">Select Appliance *</span>
          <div className="grid gap-3 sm:grid-cols-3">
            {APPLIANCE_CARDS.map((card) => {
              const Icon = card.Icon;
              const selected = appliance === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSelectAppliance(card.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[76px] items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition cursor-pointer sm:flex-col sm:items-start sm:gap-2 ${
                    selected
                      ? 'border-sky-600 bg-sky-50 text-sky-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-sky-300'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      selected ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-sm font-extrabold">{card.label}</span>
                    <span className="block text-[11px] text-slate-500">{card.sub}</span>
                  </div>
                </button>
              );
            })}
          </div>
          {errors.appliance && (
            <p className="mt-1.5 text-xs font-semibold text-rose-600">{errors.appliance}</p>
          )}
        </div>

        {/* Brand & Problem */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bs-brand" className="mb-1.5 block text-sm font-bold text-slate-800">
              Brand *
            </label>
            <select
              id="bs-brand"
              value={brand}
              disabled={!appliance}
              onChange={(e) => {
                setBrand(e.target.value);
                if (errors.brand) setErrors((p) => ({ ...p, brand: undefined }));
              }}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">
                {appliance ? 'Choose brand...' : 'Select appliance first'}
              </option>
              {currentOptions.brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              {appliance && <option value="Other">Other</option>}
            </select>
            {errors.brand && (
              <p className="mt-1 text-xs font-semibold text-rose-600">{errors.brand}</p>
            )}

            {brand === 'Other' && (
              <div className="mt-2.5">
                <input
                  type="text"
                  value={otherBrand}
                  onChange={(e) => {
                    setOtherBrand(e.target.value);
                    if (errors.otherBrand) setErrors((p) => ({ ...p, otherBrand: undefined }));
                  }}
                  placeholder="Enter brand name"
                  aria-label="Other brand name"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
                />
                {errors.otherBrand && (
                  <p className="mt-1 text-xs font-semibold text-rose-600">{errors.otherBrand}</p>
                )}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="bs-problem" className="mb-1.5 block text-sm font-bold text-slate-800">
              Problem *
            </label>
            <select
              id="bs-problem"
              value={problem}
              disabled={!appliance}
              onChange={(e) => {
                setProblem(e.target.value);
                if (errors.problem) setErrors((p) => ({ ...p, problem: undefined }));
              }}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">
                {appliance ? 'Choose problem...' : 'Select appliance first'}
              </option>
              {currentOptions.problems.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              {appliance && <option value="Other">Other</option>}
            </select>
            {errors.problem && (
              <p className="mt-1 text-xs font-semibold text-rose-600">{errors.problem}</p>
            )}

            {problem === 'Other' && (
              <div className="mt-2.5">
                <textarea
                  rows={2}
                  value={otherProblem}
                  onChange={(e) => {
                    setOtherProblem(e.target.value);
                    if (errors.otherProblem) setErrors((p) => ({ ...p, otherProblem: undefined }));
                  }}
                  placeholder="Describe the issue..."
                  aria-label="Describe other problem"
                  className="w-full rounded-xl border border-slate-300 p-3 text-base"
                />
                {errors.otherProblem && (
                  <p className="mt-1 text-xs font-semibold text-rose-600">{errors.otherProblem}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Address & Pincode */}
        <div>
          <label htmlFor="bs-address" className="mb-1.5 block text-sm font-bold text-slate-800">
            Doorstep Address *
          </label>
          <textarea
            id="bs-address"
            rows={3}
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (errors.address) setErrors((p) => ({ ...p, address: undefined }));
            }}
            placeholder="Door No, Street, Landmark, Town / City"
            className="w-full rounded-xl border border-slate-300 p-3.5 text-base"
          />
          {errors.address && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{errors.address}</p>
          )}
        </div>

        <div className="sm:w-1/2">
          <label htmlFor="bs-pincode" className="mb-1.5 block text-sm font-bold text-slate-800">
            Pincode *
          </label>
          <input
            id="bs-pincode"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
              if (errors.pincode) setErrors((p) => ({ ...p, pincode: undefined }));
            }}
            placeholder="6-digit pincode (e.g. 627756)"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base"
          />
          {errors.pincode && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{errors.pincode}</p>
          )}
        </div>

        <Button
          type="submit"
          variant="heat"
          size="lg"
          disabled={submitting}
          className="min-h-[52px] w-full text-base"
        >
          <Wrench className="h-5 w-5" />
          {submitting ? 'Submitting Request...' : 'Book Service Now'}
        </Button>
      </form>
    </Section>
  );
}
