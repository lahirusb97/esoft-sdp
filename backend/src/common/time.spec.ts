import { describe, expect, it } from 'vitest';
import { describeSlot, localDate, slotStart } from './time.js';

describe('Time helpers (unit)', () => {
  it('reads a slot as local clinic time', () => {
    const d = slotStart({ date: '2026-12-10', startTime: '09:30:00' });
    expect([
      d.getFullYear(),
      d.getMonth() + 1,
      d.getDate(),
      d.getHours(),
      d.getMinutes(),
    ]).toEqual([2026, 12, 10, 9, 30]);
  });

  it('formats the local calendar date with leading zeros', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('keeps the local date just before midnight and on New Year', () => {
    expect(localDate(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31');
    expect(localDate(new Date(2027, 0, 1, 0, 0, 0))).toBe('2027-01-01');
  });

  it('describes a slot without seconds and without clinical detail', () => {
    expect(describeSlot({ date: '2026-12-10', startTime: '09:00:00' })).toBe(
      '2026-12-10 at 09:00',
    );
  });
});
