/** Money and dates the way an Egyptian shop reads them: Arabic labels, Latin digits. */

const money = new Intl.NumberFormat("ar-EG-u-nu-latn", {
  style: "currency",
  currency: "EGP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const quantity = new Intl.NumberFormat("ar-EG-u-nu-latn", { maximumFractionDigits: 0 });

const day = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  timeZone: "Africa/Cairo",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateTime = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  timeZone: "Africa/Cairo",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatMoney(value: number): string {
  return money.format(value);
}

export function formatQuantity(value: number): string {
  return quantity.format(value);
}

export function formatDay(value: string | Date): string {
  return day.format(typeof value === "string" ? new Date(value) : value);
}

export function formatDateTime(value: string | Date): string {
  return dateTime.format(typeof value === "string" ? new Date(value) : value);
}

/** yyyy-mm-dd in Cairo time, for the invoice list's from/to filters. */
export function cairoDateParam(value: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

/** The current Cairo day as a closed window with an explicit offset.
 *  A bare date reaches the API as midnight, which silently excludes the whole day. */
export function cairoDayWindow(value: Date = new Date()): { from: string; to: string } {
  const day = cairoDateParam(value);
  return { from: `${day}T00:00:00+02:00`, to: `${day}T23:59:59+02:00` };
}
