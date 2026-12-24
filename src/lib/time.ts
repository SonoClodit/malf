// Start of the relationship: local midnight, 19 marzo 2026.
export const START_DATE = new Date(2026, 2, 19);
const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
// Rounded, so the hour lost or gained with daylight saving never shifts the count.
const daysBetween = (from: Date, to: Date) => Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
const afterMonths = (n: number) => new Date(START_DATE.getFullYear(), START_DATE.getMonth() + n, START_DATE.getDate());
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function monthsTogether(now: Date) {
  const months = (now.getFullYear() - START_DATE.getFullYear()) * 12 + now.getMonth() - START_DATE.getMonth();
  return Math.max(0, now.getDate() < START_DATE.getDate() ? months - 1 : months);
}

export function togetherStats(now: Date) {
  const months = monthsTogether(now);
  const years = Math.floor(months / 12);
  const rest = daysBetween(afterMonths(months), now);
  const parts = [
    years > 0 && plural(years, 'anno', 'anni'),
    months % 12 > 0 && plural(months % 12, 'mese', 'mesi'),
    rest > 0 && plural(rest, 'giorno', 'giorni'),
  ].filter(Boolean) as string[];
  const span = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0] ?? '';
  return { days: Math.max(0, daysBetween(START_DATE, now)), span };
}

export type Milestone = { label: string; date: Date; inDays: number };

// The next dates worth celebrating: the coming month, the coming hundred days, the coming anniversary.
export function nextMilestones(now: Date): Milestone[] {
  const { days } = togetherStats(now);
  const done = monthsTogether(now);
  const month = daysBetween(afterMonths(done), now) === 0 && done > 0 ? done : done + 1;
  const year = Math.ceil(month / 12);
  const hundred = Math.max(1, Math.ceil(days / 100)) * 100;
  const list = [
    { label: `${plural(year, 'anno', 'anni')} insieme`, date: afterMonths(year * 12) },
    { label: `${plural(month, 'mese', 'mesi')} insieme`, date: afterMonths(month) },
    { label: `${hundred.toLocaleString('it-IT')} giorni`, date: new Date(2026, 2, 19 + hundred) },
  ];
  return list
    .filter((item, i) => list.findIndex((other) => other.date.getTime() === item.date.getTime()) === i)
    .map((item) => ({ ...item, inDays: daysBetween(now, item.date) }))
    .sort((a, b) => a.inDays - b.inDays);
}

// Same number all day long, on both phones.
export const dayIndex = (now: Date, length: number) => Math.abs(daysBetween(START_DATE, now)) % length;

export const formatDate = (value: number | Date) =>
  new Date(value).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

export function formatWhen(timestamp: number, now = new Date()) {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const ago = daysBetween(date, now);
  if (ago === 0) return `Oggi, ${time}`;
  if (ago === 1) return `Ieri, ${time}`;
  return `${date.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}, ${time}`;
}
