export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const MONTH_SHORT = MONTH_NAMES.map((m) => m.slice(0, 3));

export const count = (n) => Number(n).toLocaleString("en-GB");

export const pounds = (n, digits = 0) =>
  `£${Number(n).toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const shortPounds = (n) => {
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}M`;
  if (n >= 10_000) return `£${Math.round(n / 1_000)}k`;
  if (n >= 1_000) return `£${(n / 1_000).toFixed(1)}k`;
  return `£${Math.round(n)}`;
};

/** Axis ticks are round numbers, so keep their exact value: £22.5k, not £23k. */
export const axisPounds = (n) => {
  if (n >= 1_000_000) return `£${+(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `£${+(n / 1_000).toFixed(2)}k`;
  return `£${n}`;
};

export const percent = (part, whole) => {
  const p = whole > 0 ? (part / whole) * 100 : 0;
  if (p > 0 && p < 0.1) return "<0.1%";
  return `${p >= 10 ? Math.round(p) : p.toFixed(1)}%`;
};

/** "2011-11" → { year: 2011, month: 10 } (month counts from 0). */
export const parseMonth = (ym) => {
  const [year, month] = ym.split("-").map(Number);
  return { year, month: month - 1 };
};

export const longMonth = (ym) => {
  const { year, month } = parseMonth(ym);
  return `${MONTH_NAMES[month]} ${year}`;
};

export const shortMonth = (ym) => {
  const { year, month } = parseMonth(ym);
  return `${MONTH_SHORT[month]} ${String(year).slice(2)}`;
};
