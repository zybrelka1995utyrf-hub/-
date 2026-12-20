/**
 * Смещение часового пояса (в часах) для местного времени в зоне tz.
 * Использует Intl (встроенную базу tzdata), поэтому учитывает летнее время
 * и исторические изменения поясов. Если Intl недоступен — возвращает null.
 */
export function tzOffsetHours(
  tz: string,
  y: number,
  m: number,
  d: number,
  h: number,
  min: number,
): number | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const offsetAt = (utcMs: number) => {
      const parts: Record<string, number> = {};
      for (const p of fmt.formatToParts(new Date(utcMs))) {
        if (p.type !== 'literal') parts[p.type] = Number(p.value);
      }
      const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute);
      return (asUtc - utcMs) / 3600_000;
    };
    const local = Date.UTC(y, m - 1, d, h, min);
    // Две итерации, чтобы корректно попасть в нужную сторону перехода на летнее время
    let off = offsetAt(local);
    off = offsetAt(local - off * 3600_000);
    if (!Number.isFinite(off)) return null;
    return Math.round(off * 4) / 4;
  } catch {
    return null;
  }
}

export const formatOffset = (h: number) => {
  const sign = h >= 0 ? '+' : '−';
  const a = Math.abs(h);
  const hh = Math.floor(a);
  const mm = Math.round((a - hh) * 60);
  return `UTC${sign}${hh}${mm ? `:${String(mm).padStart(2, '0')}` : ''}`;
};
