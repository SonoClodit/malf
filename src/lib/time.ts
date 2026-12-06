// Start of the relationship: local midnight, 19 marzo 2026.
export const START_DATE = new Date(2026, 2, 19);

export function togetherStats(now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.round((today.getTime() - START_DATE.getTime()) / 86_400_000));
  let months = (now.getFullYear() - START_DATE.getFullYear()) * 12 + now.getMonth() - START_DATE.getMonth();
  if (now.getDate() < START_DATE.getDate()) months -= 1;
  return { days, months: Math.max(1, months) };
}

export const formatDate = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
