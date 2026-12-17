export function formatRupees(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toTenDigits(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

export function buildWhatsAppLink(phone, message) {
  const digits = toTenDigits(phone);
  const encoded = encodeURIComponent(message || '');
  return digits ? `https://wa.me/91${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
