import Holidays from 'date-holidays';

const holidayEngine = new Holidays();

export const holidayService = {
  getSupportedRegions() {
    const countries = holidayEngine.getCountries('en') || {};
    return Object.entries(countries)
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  getHolidays({ year = new Date().getFullYear(), region = 'UA' }) {
    const normalizedRegion = (region || 'UA').toUpperCase();
    const hd = new Holidays(normalizedRegion);
    const rawHolidays = hd.getHolidays(Number(year), 'en') || [];

    return rawHolidays
      .filter((h) => h.type === 'public' || h.type === 'bank' || h.type === 'observance')
      .map((h) => ({
        id: `holiday-${normalizedRegion}-${h.date.slice(0, 10)}-${h.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title: h.name,
        date: h.date.slice(0, 10),
        startDate: h.start,
        endDate: h.end,
        type: h.type,
        region: normalizedRegion,
        isHoliday: true,
      }));
  },
};
