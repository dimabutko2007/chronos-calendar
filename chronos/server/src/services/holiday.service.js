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

    const seenEntries = new Set();
    const seenIds = new Set();
    const results = [];

    for (const h of rawHolidays) {
      if (h.type !== 'public' && h.type !== 'bank' && h.type !== 'observance') continue;
      if (!h.date || !h.name) continue;

      const date = String(h.date).slice(0, 10);
      const title = String(h.name).trim();
      const dedupeKey = `${date}|${title.toLowerCase()}`;
      if (seenEntries.has(dedupeKey)) continue;
      seenEntries.add(dedupeKey);

      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'holiday';
      let id = `holiday-${normalizedRegion}-${date}-${slug}`;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `holiday-${normalizedRegion}-${date}-${slug}-${suffix}`;
        suffix += 1;
      }
      seenIds.add(id);

      results.push({
        id,
        title,
        date,
        startDate: h.start,
        endDate: h.end,
        type: h.type,
        substitute: Boolean(h.substitute),
        region: normalizedRegion,
        isHoliday: true,
      });
    }

    return results;
  },
};
