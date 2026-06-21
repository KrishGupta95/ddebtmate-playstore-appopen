// ─────────────────────────────────────────────────────────────
// Currency Formatting & Date Helpers
// ─────────────────────────────────────────────────────────────

// ─── Global Currency State ───
// Updated by CurrencyContext so pure functions can read it.
let _currencySymbol = '$';
let _currencyCode = 'USD';

export function setGlobalCurrency(symbol, code) {
  _currencySymbol = symbol;
  _currencyCode = code;
}

export function getGlobalCurrencySymbol() {
  return _currencySymbol;
}

/**
 * Format a number with the currently selected currency symbol.
 * Uses Indian grouping for INR, standard Western grouping for others.
 */
export function formatINR(amount) {
  if (amount === null || amount === undefined) return `${_currencySymbol}0`;

  const num = Math.abs(Number(amount));
  const isNegative = Number(amount) < 0;
  const prefix = `${isNegative ? '-' : ''}${_currencySymbol}`;

  // JPY / KRW have no decimal places
  const noDecimals = _currencyCode === 'JPY' || _currencyCode === 'KRW';

  if (_currencyCode === 'INR') {
    // Indian grouping: last 3 digits, then groups of 2
    if (num < 1000) {
      return `${prefix}${num.toFixed(0)}`;
    }
    const str = num.toFixed(0);
    const lastThree = str.slice(-3);
    const rest = str.slice(0, -3);
    const formatted = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    return `${prefix}${formatted ? formatted + ',' : ''}${lastThree}`;
  }

  // Western grouping: groups of 3
  if (noDecimals) {
    return `${prefix}${num.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  }

  if (num < 1000) {
    return `${prefix}${num.toFixed(0)}`;
  }

  const str = num.toFixed(0);
  return `${prefix}${str.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/**
 * Format a number compactly with the current currency.
 * For INR: ₹1.5L, ₹12K. For others: $1.5M, $12K, etc.
 */
export function formatINRCompact(amount) {
  const num = Math.abs(Number(amount));

  if (_currencyCode === 'INR') {
    if (num >= 10000000) return `${_currencySymbol}${(num / 10000000).toFixed(1)}Cr`;
    if (num >= 100000) return `${_currencySymbol}${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${_currencySymbol}${(num / 1000).toFixed(1)}K`;
  } else {
    if (num >= 1000000000) return `${_currencySymbol}${(num / 1000000000).toFixed(1)}B`;
    if (num >= 1000000) return `${_currencySymbol}${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${_currencySymbol}${(num / 1000).toFixed(1)}K`;
  }

  return formatINR(amount);
}

/**
 * Format a timestamp to a human-readable relative string.
 * "Today, 4:30 PM" / "Yesterday, 2:15 PM" / "12 May, 3:20 PM"
 */
export function formatTimestamp(dateStr) {
  if (!dateStr) return '';

  const date = new Date(dateStr);
  const now = new Date();

  const timeStr = date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  // Check if same day
  if (isSameDay(date, now)) {
    return `Today, ${timeStr}`;
  }

  // Check if yesterday
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return `Yesterday, ${timeStr}`;
  }

  // Otherwise show date
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getDate()} ${months[date.getMonth()]}, ${timeStr}`;
}

/**
 * Format just the date portion: "12 May 2025"
 */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Check if a due date has passed.
 */
export function isOverdue(dueDate) {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
}

/**
 * Get days until due date (negative if overdue).
 */
export function daysUntilDue(dueDate) {
  if (!dueDate) return null;
  const diff = new Date(dueDate) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Get status display config
 */
export function getStatusConfig(status, colors) {
  switch (status) {
    case 'pending':
      return { label: 'Pending', color: colors.warning, bg: colors.warningMuted };
    case 'partial':
      return { label: 'Partial', color: colors.accent, bg: colors.accentMuted };
    case 'paid':
      return { label: 'Paid', color: colors.mint, bg: colors.mintMuted };
    case 'overdue':
      return { label: 'Overdue', color: colors.danger, bg: colors.dangerMuted };
    default:
      return { label: status, color: colors.textMuted, bg: colors.shimmer };
  }
}
