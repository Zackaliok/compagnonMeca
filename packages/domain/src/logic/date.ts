/**
 * Calendar arithmetic on the `AAAA-MM-JJ` strings the app stores (see
 * `isoDateSchema`). Everything here goes through UTC on purpose: doing
 * `new Date('2026-03-29')` then `setDate(+1)` in a local timezone lands on
 * the wrong day around DST changes, and an entretien that silently moves a
 * day is exactly the kind of bug nobody reports.
 */

/** Calendar date without a time component, e.g. `2026-07-28`. */
export type IsoDate = string;

const MS_PER_DAY = 86_400_000;

function toUtc(date: IsoDate): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

function fromUtc(timestamp: number): IsoDate {
  return new Date(timestamp).toISOString().slice(0, 10);
}

/**
 * Today in the user's own timezone — read from the local calendar parts,
 * not from `toISOString()`, which would still say "yesterday" until 1am in
 * Paris and make an entretien due today look overdue.
 */
export function todayIsoDate(now: Date = new Date()): IsoDate {
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** The date part of a stored `createdAt`/`updatedAt` timestamp. */
export function isoDateOf(timestamp: string): IsoDate {
  return timestamp.slice(0, 10);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtc(toUtc(date) + Math.round(days) * MS_PER_DAY);
}

/**
 * Calendar-month arithmetic, clamped to the end of the target month:
 * a service done on 31 January and due in one month lands on 28 February,
 * not on 3 March the way naive date rollover would put it.
 */
export function addMonths(date: IsoDate, months: number): IsoDate {
  const [year, month, day] = date.split('-').map(Number);
  const target = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1 + Math.round(months), 1));
  const lastDayOfTarget = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day ?? 1, lastDayOfTarget));
  return fromUtc(target.getTime());
}

/** Whole days from `from` to `to`; negative when `to` is in the past. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}

export function compareIsoDates(a: IsoDate, b: IsoDate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function minIsoDate(a: IsoDate, b: IsoDate): IsoDate {
  return a <= b ? a : b;
}

/** `2026-07` — what the calendar groups its entries by. */
export function monthKey(date: IsoDate): string {
  return date.slice(0, 7);
}

export function addMonthsToKey(month: string, delta: number): string {
  return monthKey(addMonths(`${month.slice(0, 7)}-01`, delta));
}

export function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year ?? 1970, monthNumber ?? 1, 0)).getUTCDate();
}

/**
 * How many blank cells a month grid needs before its first day, counting
 * from Monday — the week the French calendar starts on, and the one the
 * maquette's `L M M J V S D` header spells out.
 */
export function leadingBlankDays(month: string): number {
  const sunday0 = new Date(toUtc(`${month.slice(0, 7)}-01`)).getUTCDay();
  return (sunday0 + 6) % 7;
}

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const monthFormatter = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** `12 mars 2026`. */
export function formatIsoDate(date: IsoDate): string {
  return dayFormatter.format(new Date(toUtc(date)));
}

/** `mars 2026`, from either a date or a `monthKey()`. */
export function formatMonth(monthOrDate: string): string {
  return monthFormatter.format(new Date(toUtc(`${monthOrDate.slice(0, 7)}-01`)));
}

/**
 * How far off a date is, in words: `aujourd'hui`, `dans 3 jours`,
 * `il y a 2 semaines`. Weeks and months rather than raw day counts past a
 * point — "dans 87 jours" is a number, "dans 3 mois" is an answer.
 */
export function formatDayDistance(days: number): string {
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'demain';
  if (days === -1) return 'hier';

  const magnitude = Math.abs(days);
  const amount =
    magnitude < 14
      ? `${magnitude} jours`
      : magnitude < 60
        ? `${Math.round(magnitude / 7)} semaines`
        : magnitude < 365
          ? `${Math.round(magnitude / 30)} mois`
          : years(magnitude);

  return days > 0 ? `dans ${amount}` : `il y a ${amount}`;
}

/** `1 an`, `1,5 ans` — one decimal, because "dans 2 ans" hides six months. */
function years(days: number): string {
  const count = Math.round((days / 365) * 10) / 10;
  return count === 1 ? '1 an' : `${count} ans`.replace('.', ',');
}
