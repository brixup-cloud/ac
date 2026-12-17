export const SAVED_CUSTOMER_KEY = 'sma_saved_customer_info';

export function readSavedCustomer() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SAVED_CUSTOMER_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCustomerInfo(patch) {
  if (typeof window === 'undefined') return;
  try {
    const current = readSavedCustomer();
    localStorage.setItem(SAVED_CUSTOMER_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // ignore storage errors
  }
}

export function clearSavedPhone() {
  if (typeof window === 'undefined') return;
  try {
    const current = readSavedCustomer();
    if ('phone' in current) {
      const rest = { ...current };
      delete rest.phone;
      localStorage.setItem(SAVED_CUSTOMER_KEY, JSON.stringify(rest));
    }
  } catch {
    // ignore storage errors
  }
}
