/** "NO_SHOW" -> "No show" */
export function label(value: string): string {
  const text = value.replaceAll("_", " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const time = (value: string) => value.slice(0, 5);

export const slotLabel = (s: { date: string; startTime: string; endTime: string }) =>
  `${s.date}, ${time(s.startTime)}–${time(s.endTime)}`;

export function todayIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const consultationTypes: [value: string, text: string][] = [
  ["IN_PERSON", "In person"],
  ["ONLINE", "Online"],
];
