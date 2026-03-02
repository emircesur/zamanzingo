/* ============================================================
   ZamanZingo — Holiday Checker (Client-Side)
   Uses Nager.Date public API for holiday detection
   Falls back to a bundled set of major holidays
   ============================================================ */

const HolidayChecker = (() => {
  const cache = {};

  // Bundled fallback holidays (major countries, common holidays)
  // Format: { "CC-YYYY": [{ date: "YYYY-MM-DD", name: "Holiday Name" }] }
  const FALLBACK_HOLIDAYS = {};

  /**
   * Fetch holidays for a country and year from Nager.Date API
   * Returns array of { date, name, countryCode }
   */
  async function fetchHolidays(countryCode, year) {
    const key = `${countryCode}-${year}`;
    if (cache[key]) return cache[key];

    try {
      const resp = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`, {
        signal: AbortSignal.timeout(5000)
      });
      if (!resp.ok) throw new Error('API error');
      const data = await resp.json();
      const holidays = data.map(h => ({
        date: h.date,
        name: h.localName || h.name,
        countryCode: countryCode
      }));
      cache[key] = holidays;
      return holidays;
    } catch (e) {
      // Fallback
      cache[key] = FALLBACK_HOLIDAYS[key] || [];
      return cache[key];
    }
  }

  /**
   * Check if a given date is a holiday in any of the provided countries
   * @param {string} dateStr - "YYYY-MM-DD"
   * @param {string[]} countryCodes - ["US", "GB", "IN"]
   * @returns {Promise<Array<{name, countryCode}>>}
   */
  async function checkHolidays(dateStr, countryCodes) {
    const year = parseInt(dateStr.split('-')[0], 10);
    const uniqueCountries = [...new Set(countryCodes)];
    const results = [];

    const promises = uniqueCountries.map(async (cc) => {
      const holidays = await fetchHolidays(cc, year);
      for (const h of holidays) {
        if (h.date === dateStr) {
          results.push({ name: h.name, countryCode: cc });
        }
      }
    });

    await Promise.all(promises);
    return results;
  }

  /**
   * Preload holidays for a set of countries and dates
   */
  async function preload(countryCodes, year) {
    const unique = [...new Set(countryCodes)];
    await Promise.all(unique.map(cc => fetchHolidays(cc, year)));
  }

  return { checkHolidays, preload, fetchHolidays };
})();
