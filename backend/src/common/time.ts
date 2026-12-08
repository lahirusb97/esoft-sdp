/** Schedule dates and times are stored as the clinic's local time. */
export function slotStart(slot: { date: string; startTime: string }): Date {
  return new Date(`${slot.date}T${slot.startTime}`);
}

export function today(): string {
  return localDate(new Date());
}

/** The local calendar date of `d` as YYYY-MM-DD. */
export function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function describeSlot(slot: {
  date: string;
  startTime: string;
}): string {
  return `${slot.date} at ${slot.startTime.slice(0, 5)}`;
}
