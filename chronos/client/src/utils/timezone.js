import { format } from 'date-fns';

export const TIMEZONE_OPTIONS = [
  { value: 'UTC-11:00', label: 'UTC-11:00 (Pago Pago, Alofi, Midway)' },
  { value: 'UTC-10:00', label: 'UTC-10:00 (Honolulu, Papeete, Avarua)' },
  { value: 'UTC-09:00', label: 'UTC-09:00 (Juneau, Anchorage, Rikitea)' },
  { value: 'UTC-08:00', label: 'UTC-08:00 (Sacramento, Victoria, Whitehorse)' },
  { value: 'UTC-07:00', label: 'UTC-07:00 (Phoenix, Edmonton, Denver)' },
  { value: 'UTC-06:00', label: 'UTC-06:00 (Mexico City, Guatemala City, San Jose)' },
  { value: 'UTC-05:00', label: 'UTC-05:00 (Washington D.C., Ottawa, Bogota)' },
  { value: 'UTC-04:00', label: 'UTC-04:00 (Santiago, Caracas, Santo Domingo)' },
  { value: 'UTC-03:00', label: 'UTC-03:00 (Brasilia, Buenos Aires, Montevideo)' },
  { value: 'UTC-02:00', label: 'UTC-02:00 (Nuuk, King Edward Point, Noronha)' },
  { value: 'UTC-01:00', label: 'UTC-01:00 (Praia, Ponta Delgada, Mindelo)' },
  { value: 'UTC+00:00', label: 'UTC+00:00 (London, Dublin, Lisbon)' },
  { value: 'UTC+01:00', label: 'UTC+01:00 (Berlin, Paris, Warsaw)' },
  { value: 'UTC+02:00', label: 'UTC+02:00 (Kyiv, Athens, Cairo)' },
  { value: 'UTC+03:00', label: 'UTC+03:00 (Riyadh, Nairobi, Baghdad)' },
  { value: 'UTC+04:00', label: 'UTC+04:00 (Abu Dhabi, Baku, Tbilisi)' },
  { value: 'UTC+05:00', label: 'UTC+05:00 (Tashkent, Islamabad, Astana)' },
  { value: 'UTC+05:30', label: 'UTC+05:30 (New Delhi, Colombo, Sri Jayawardenepura)' },
  { value: 'UTC+06:00', label: 'UTC+06:00 (Dhaka, Bishkek, Thimphu)' },
  { value: 'UTC+07:00', label: 'UTC+07:00 (Bangkok, Hanoi, Jakarta)' },
  { value: 'UTC+08:00', label: 'UTC+08:00 (Beijing, Singapore, Kuala Lumpur)' },
  { value: 'UTC+09:00', label: 'UTC+09:00 (Tokyo, Seoul, Pyongyang)' },
  { value: 'UTC+10:00', label: 'UTC+10:00 (Canberra, Port Moresby, Hagatna)' },
  { value: 'UTC+11:00', label: 'UTC+11:00 (Honiara, Port Vila, Noumea)' },
  { value: 'UTC+12:00', label: 'UTC+12:00 (Wellington, Suva, Tarawa)' },
  { value: 'UTC+13:00', label: "UTC+13:00 (Nuku'alofa, Apia, Fakaofo)" },
  { value: 'UTC+14:00', label: 'UTC+14:00 (Kiritimati, Tabwakea, Banana)' },
];

export function normalizeToUtcBand(rawTz) {
  if (!rawTz) return 'UTC+00:00';
  if (/^UTC[+-]\d{2}:\d{2}$/.test(rawTz)) return rawTz;
  if (rawTz === 'UTC' || rawTz === 'Etc/UTC' || rawTz === 'GMT') return 'UTC+00:00';

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: rawTz,
      timeZoneName: 'longOffset',
    }).formatToParts(new Date());
    const gmtOffset = parts.find((p) => p.type === 'timeZoneName')?.value || '';
    if (gmtOffset === 'GMT') return 'UTC+00:00';
    const match = gmtOffset.match(/^GMT([+-]\d{2}:\d{2})$/);
    if (match) {
      const candidate = `UTC${match[1]}`;
      if (TIMEZONE_OPTIONS.some((o) => o.value === candidate)) {
        return candidate;
      }
    }
  } catch {
    // fallback below
  }

  return 'UTC+00:00';
}

/**
 * Returns the offset east of UTC in minutes for either a `UTC±HH:MM` band
 * or an IANA timezone string.
 */
export function getTimezoneOffsetMinutes(tz, referenceDate = new Date()) {
  if (!tz) return -referenceDate.getTimezoneOffset();

  const bandMatch = String(tz).match(/^UTC([+-])(\d{2}):(\d{2})$/);
  if (bandMatch) {
    const sign = bandMatch[1] === '+' ? 1 : -1;
    return sign * (Number(bandMatch[2]) * 60 + Number(bandMatch[3]));
  }

  if (tz === 'UTC' || tz === 'Etc/UTC' || tz === 'GMT') return 0;

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'longOffset',
    }).formatToParts(referenceDate);
    const gmtOffset = parts.find((p) => p.type === 'timeZoneName')?.value || '';
    if (gmtOffset === 'GMT') return 0;
    const match = gmtOffset.match(/^GMT([+-])(\d{2}):(\d{2})$/);
    if (match) {
      const sign = match[1] === '+' ? 1 : -1;
      return sign * (Number(match[2]) * 60 + Number(match[3]));
    }
  } catch {
    // fallback to browser local offset
  }

  return -referenceDate.getTimezoneOffset();
}

/**
 * Shifts a UTC instant into a Date whose local getters (getHours, getDate, date-fns format)
 * match the wall-clock time in `tz`.
 */
export function toZonedWallDate(utcInput, tz) {
  const d = new Date(utcInput);
  if (Number.isNaN(d.getTime())) return d;
  const targetOffsetMin = getTimezoneOffsetMinutes(tz, d);
  const browserOffsetMin = -d.getTimezoneOffset();
  const deltaMin = targetOffsetMin - browserOffsetMin;
  return new Date(d.getTime() + deltaMin * 60000);
}

/**
 * Returns current wall-clock Date in `tz`.
 */
export function getZonedNow(tz) {
  return toZonedWallDate(new Date(), tz);
}

/**
 * Formats a UTC instant into a `yyyy-MM-dd'T'HH:mm` string in `tz` for datetime-local inputs.
 */
export function toZonedDateTimeInput(utcInput, tz) {
  const wall = toZonedWallDate(utcInput, tz);
  return format(wall, "yyyy-MM-dd'T'HH:mm");
}

/**
 * Converts a `yyyy-MM-dd'T'HH:mm` wall-clock string entered in `tz` into a UTC ISO string.
 */
export function zonedInputToUtcIso(wallInput, tz) {
  const match = String(wallInput).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) {
    return new Date(wallInput).toISOString();
  }
  const [, y, m, d, hh, mm] = match.map(Number);
  const wallUtcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
  const offsetMin = getTimezoneOffsetMinutes(tz, new Date(wallUtcMs));
  return new Date(wallUtcMs - offsetMin * 60000).toISOString();
}

export function formatUtcBandBadge(tz) {
  if (!tz) return 'UTC+00:00';
  return normalizeToUtcBand(tz);
}
