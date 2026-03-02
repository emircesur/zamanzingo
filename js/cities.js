/* ============================================================
   ZamanZingo — City & Timezone Database
   Comprehensive list of major cities with IANA zones, coords, country codes
   ============================================================ */

const CITY_DATABASE = [
  // North America
  { city: "New York", country: "US", flag: "🇺🇸", tz: "America/New_York", lat: 40.71, lng: -74.01, aliases: ["NYC", "Manhattan", "EST", "EDT"] },
  { city: "Los Angeles", country: "US", flag: "🇺🇸", tz: "America/Los_Angeles", lat: 34.05, lng: -118.24, aliases: ["LA", "PST", "PDT", "Hollywood"] },
  { city: "Chicago", country: "US", flag: "🇺🇸", tz: "America/Chicago", lat: 41.88, lng: -87.63, aliases: ["CST", "CDT"] },
  { city: "Denver", country: "US", flag: "🇺🇸", tz: "America/Denver", lat: 39.74, lng: -104.99, aliases: ["MST", "MDT", "Mountain"] },
  { city: "San Francisco", country: "US", flag: "🇺🇸", tz: "America/Los_Angeles", lat: 37.77, lng: -122.42, aliases: ["SFO", "SF", "Bay Area"] },
  { city: "Seattle", country: "US", flag: "🇺🇸", tz: "America/Los_Angeles", lat: 47.61, lng: -122.33, aliases: ["SEA"] },
  { city: "Houston", country: "US", flag: "🇺🇸", tz: "America/Chicago", lat: 29.76, lng: -95.37, aliases: ["IAH"] },
  { city: "Phoenix", country: "US", flag: "🇺🇸", tz: "America/Phoenix", lat: 33.45, lng: -112.07, aliases: ["PHX"] },
  { city: "Anchorage", country: "US", flag: "🇺🇸", tz: "America/Anchorage", lat: 61.22, lng: -149.90, aliases: ["AKST", "Alaska"] },
  { city: "Honolulu", country: "US", flag: "🇺🇸", tz: "Pacific/Honolulu", lat: 21.31, lng: -157.86, aliases: ["HST", "Hawaii"] },
  { city: "Toronto", country: "CA", flag: "🇨🇦", tz: "America/Toronto", lat: 43.65, lng: -79.38, aliases: ["YYZ"] },
  { city: "Vancouver", country: "CA", flag: "🇨🇦", tz: "America/Vancouver", lat: 49.28, lng: -123.12, aliases: ["YVR"] },
  { city: "Montreal", country: "CA", flag: "🇨🇦", tz: "America/Toronto", lat: 45.50, lng: -73.57, aliases: ["YUL"] },
  { city: "Mexico City", country: "MX", flag: "🇲🇽", tz: "America/Mexico_City", lat: 19.43, lng: -99.13, aliases: ["CDMX", "MEX"] },
  { city: "Bogotá", country: "CO", flag: "🇨🇴", tz: "America/Bogota", lat: 4.71, lng: -74.07, aliases: ["BOG"] },
  { city: "São Paulo", country: "BR", flag: "🇧🇷", tz: "America/Sao_Paulo", lat: -23.55, lng: -46.63, aliases: ["GRU", "Sao Paulo"] },
  { city: "Buenos Aires", country: "AR", flag: "🇦🇷", tz: "America/Argentina/Buenos_Aires", lat: -34.60, lng: -58.38, aliases: ["EZE"] },
  { city: "Lima", country: "PE", flag: "🇵🇪", tz: "America/Lima", lat: -12.05, lng: -77.04, aliases: ["LIM"] },
  { city: "Santiago", country: "CL", flag: "🇨🇱", tz: "America/Santiago", lat: -33.45, lng: -70.67, aliases: ["SCL"] },

  // Europe
  { city: "London", country: "GB", flag: "🇬🇧", tz: "Europe/London", lat: 51.51, lng: -0.13, aliases: ["LON", "LHR", "GMT", "BST", "UK"] },
  { city: "Paris", country: "FR", flag: "🇫🇷", tz: "Europe/Paris", lat: 48.86, lng: 2.35, aliases: ["CDG", "CET", "CEST"] },
  { city: "Berlin", country: "DE", flag: "🇩🇪", tz: "Europe/Berlin", lat: 52.52, lng: 13.40, aliases: ["BER", "TXL"] },
  { city: "Amsterdam", country: "NL", flag: "🇳🇱", tz: "Europe/Amsterdam", lat: 52.37, lng: 4.90, aliases: ["AMS"] },
  { city: "Madrid", country: "ES", flag: "🇪🇸", tz: "Europe/Madrid", lat: 40.42, lng: -3.70, aliases: ["MAD"] },
  { city: "Rome", country: "IT", flag: "🇮🇹", tz: "Europe/Rome", lat: 41.90, lng: 12.50, aliases: ["FCO"] },
  { city: "Zurich", country: "CH", flag: "🇨🇭", tz: "Europe/Zurich", lat: 47.38, lng: 8.54, aliases: ["ZRH"] },
  { city: "Stockholm", country: "SE", flag: "🇸🇪", tz: "Europe/Stockholm", lat: 59.33, lng: 18.07, aliases: ["ARN"] },
  { city: "Oslo", country: "NO", flag: "🇳🇴", tz: "Europe/Oslo", lat: 59.91, lng: 10.75, aliases: ["OSL"] },
  { city: "Helsinki", country: "FI", flag: "🇫🇮", tz: "Europe/Helsinki", lat: 60.17, lng: 24.94, aliases: ["HEL"] },
  { city: "Warsaw", country: "PL", flag: "🇵🇱", tz: "Europe/Warsaw", lat: 52.23, lng: 21.01, aliases: ["WAW"] },
  { city: "Prague", country: "CZ", flag: "🇨🇿", tz: "Europe/Prague", lat: 50.08, lng: 14.44, aliases: ["PRG"] },
  { city: "Vienna", country: "AT", flag: "🇦🇹", tz: "Europe/Vienna", lat: 48.21, lng: 16.37, aliases: ["VIE"] },
  { city: "Dublin", country: "IE", flag: "🇮🇪", tz: "Europe/Dublin", lat: 53.35, lng: -6.26, aliases: ["DUB"] },
  { city: "Lisbon", country: "PT", flag: "🇵🇹", tz: "Europe/Lisbon", lat: 38.72, lng: -9.14, aliases: ["LIS"] },
  { city: "Athens", country: "GR", flag: "🇬🇷", tz: "Europe/Athens", lat: 37.98, lng: 23.73, aliases: ["ATH"] },
  { city: "Bucharest", country: "RO", flag: "🇷🇴", tz: "Europe/Bucharest", lat: 44.43, lng: 26.10, aliases: ["OTP"] },
  { city: "Istanbul", country: "TR", flag: "🇹🇷", tz: "Europe/Istanbul", lat: 41.01, lng: 28.98, aliases: ["IST"] },
  { city: "Moscow", country: "RU", flag: "🇷🇺", tz: "Europe/Moscow", lat: 55.76, lng: 37.62, aliases: ["SVO", "MSK"] },
  { city: "Kyiv", country: "UA", flag: "🇺🇦", tz: "Europe/Kyiv", lat: 50.45, lng: 30.52, aliases: ["KBP", "Kiev"] },

  // Middle East
  { city: "Dubai", country: "AE", flag: "🇦🇪", tz: "Asia/Dubai", lat: 25.20, lng: 55.27, aliases: ["DXB", "UAE", "GST"] },
  { city: "Abu Dhabi", country: "AE", flag: "🇦🇪", tz: "Asia/Dubai", lat: 24.45, lng: 54.65, aliases: ["AUH"] },
  { city: "Riyadh", country: "SA", flag: "🇸🇦", tz: "Asia/Riyadh", lat: 24.69, lng: 46.72, aliases: ["RUH"] },
  { city: "Doha", country: "QA", flag: "🇶🇦", tz: "Asia/Qatar", lat: 25.29, lng: 51.53, aliases: ["DOH"] },
  { city: "Tel Aviv", country: "IL", flag: "🇮🇱", tz: "Asia/Jerusalem", lat: 32.09, lng: 34.78, aliases: ["TLV"] },
  { city: "Tehran", country: "IR", flag: "🇮🇷", tz: "Asia/Tehran", lat: 35.69, lng: 51.39, aliases: ["IKA", "IRST"] },
  { city: "Cairo", country: "EG", flag: "🇪🇬", tz: "Africa/Cairo", lat: 30.04, lng: 31.24, aliases: ["CAI"] },

  // Africa
  { city: "Lagos", country: "NG", flag: "🇳🇬", tz: "Africa/Lagos", lat: 6.52, lng: 3.38, aliases: ["LOS"] },
  { city: "Johannesburg", country: "ZA", flag: "🇿🇦", tz: "Africa/Johannesburg", lat: -26.20, lng: 28.05, aliases: ["JNB"] },
  { city: "Nairobi", country: "KE", flag: "🇰🇪", tz: "Africa/Nairobi", lat: -1.29, lng: 36.82, aliases: ["NBO", "EAT"] },
  { city: "Cape Town", country: "ZA", flag: "🇿🇦", tz: "Africa/Johannesburg", lat: -33.92, lng: 18.42, aliases: ["CPT"] },
  { city: "Casablanca", country: "MA", flag: "🇲🇦", tz: "Africa/Casablanca", lat: 33.57, lng: -7.59, aliases: ["CMN"] },
  { city: "Accra", country: "GH", flag: "🇬🇭", tz: "Africa/Accra", lat: 5.56, lng: -0.19, aliases: ["ACC"] },

  // South Asia
  { city: "Mumbai", country: "IN", flag: "🇮🇳", tz: "Asia/Kolkata", lat: 19.08, lng: 72.88, aliases: ["BOM", "Bombay", "IST"] },
  { city: "Delhi", country: "IN", flag: "🇮🇳", tz: "Asia/Kolkata", lat: 28.61, lng: 77.21, aliases: ["DEL", "New Delhi"] },
  { city: "Bangalore", country: "IN", flag: "🇮🇳", tz: "Asia/Kolkata", lat: 12.97, lng: 77.59, aliases: ["BLR", "Bengaluru"] },
  { city: "Hyderabad", country: "IN", flag: "🇮🇳", tz: "Asia/Kolkata", lat: 17.39, lng: 78.49, aliases: ["HYD"] },
  { city: "Chennai", country: "IN", flag: "🇮🇳", tz: "Asia/Kolkata", lat: 13.08, lng: 80.27, aliases: ["MAA", "Madras"] },
  { city: "Kolkata", country: "IN", flag: "🇮🇳", tz: "Asia/Kolkata", lat: 22.57, lng: 88.36, aliases: ["CCU", "Calcutta"] },
  { city: "Kathmandu", country: "NP", flag: "🇳🇵", tz: "Asia/Kathmandu", lat: 27.72, lng: 85.32, aliases: ["KTM", "NPT"] },
  { city: "Dhaka", country: "BD", flag: "🇧🇩", tz: "Asia/Dhaka", lat: 23.81, lng: 90.41, aliases: ["DAC"] },
  { city: "Colombo", country: "LK", flag: "🇱🇰", tz: "Asia/Colombo", lat: 6.93, lng: 79.85, aliases: ["CMB"] },
  { city: "Karachi", country: "PK", flag: "🇵🇰", tz: "Asia/Karachi", lat: 24.86, lng: 67.01, aliases: ["KHI"] },
  { city: "Islamabad", country: "PK", flag: "🇵🇰", tz: "Asia/Karachi", lat: 33.69, lng: 73.04, aliases: ["ISB"] },

  // East Asia
  { city: "Tokyo", country: "JP", flag: "🇯🇵", tz: "Asia/Tokyo", lat: 35.68, lng: 139.69, aliases: ["NRT", "HND", "JST"] },
  { city: "Osaka", country: "JP", flag: "🇯🇵", tz: "Asia/Tokyo", lat: 34.69, lng: 135.50, aliases: ["KIX"] },
  { city: "Seoul", country: "KR", flag: "🇰🇷", tz: "Asia/Seoul", lat: 37.57, lng: 126.98, aliases: ["ICN", "KST"] },
  { city: "Beijing", country: "CN", flag: "🇨🇳", tz: "Asia/Shanghai", lat: 39.90, lng: 116.41, aliases: ["PEK", "CST"] },
  { city: "Shanghai", country: "CN", flag: "🇨🇳", tz: "Asia/Shanghai", lat: 31.23, lng: 121.47, aliases: ["PVG"] },
  { city: "Shenzhen", country: "CN", flag: "🇨🇳", tz: "Asia/Shanghai", lat: 22.54, lng: 114.06, aliases: ["SZX"] },
  { city: "Hong Kong", country: "HK", flag: "🇭🇰", tz: "Asia/Hong_Kong", lat: 22.32, lng: 114.17, aliases: ["HKG", "HKT"] },
  { city: "Taipei", country: "TW", flag: "🇹🇼", tz: "Asia/Taipei", lat: 25.03, lng: 121.57, aliases: ["TPE"] },

  // Southeast Asia
  { city: "Singapore", country: "SG", flag: "🇸🇬", tz: "Asia/Singapore", lat: 1.35, lng: 103.82, aliases: ["SIN", "SGT"] },
  { city: "Bangkok", country: "TH", flag: "🇹🇭", tz: "Asia/Bangkok", lat: 13.76, lng: 100.50, aliases: ["BKK", "ICT"] },
  { city: "Kuala Lumpur", country: "MY", flag: "🇲🇾", tz: "Asia/Kuala_Lumpur", lat: 3.14, lng: 101.69, aliases: ["KUL"] },
  { city: "Jakarta", country: "ID", flag: "🇮🇩", tz: "Asia/Jakarta", lat: -6.21, lng: 106.85, aliases: ["CGK", "WIB"] },
  { city: "Manila", country: "PH", flag: "🇵🇭", tz: "Asia/Manila", lat: 14.60, lng: 120.98, aliases: ["MNL", "PHT"] },
  { city: "Ho Chi Minh City", country: "VN", flag: "🇻🇳", tz: "Asia/Ho_Chi_Minh", lat: 10.82, lng: 106.63, aliases: ["SGN", "Saigon"] },
  { city: "Hanoi", country: "VN", flag: "🇻🇳", tz: "Asia/Ho_Chi_Minh", lat: 21.03, lng: 105.85, aliases: ["HAN"] },

  // Central Asia
  { city: "Almaty", country: "KZ", flag: "🇰🇿", tz: "Asia/Almaty", lat: 43.24, lng: 76.95, aliases: ["ALA"] },
  { city: "Tashkent", country: "UZ", flag: "🇺🇿", tz: "Asia/Tashkent", lat: 41.30, lng: 69.28, aliases: ["TAS"] },
  { city: "Baku", country: "AZ", flag: "🇦🇿", tz: "Asia/Baku", lat: 40.41, lng: 49.87, aliases: ["GYD"] },
  { city: "Tbilisi", country: "GE", flag: "🇬🇪", tz: "Asia/Tbilisi", lat: 41.72, lng: 44.79, aliases: ["TBS"] },

  // Oceania
  { city: "Sydney", country: "AU", flag: "🇦🇺", tz: "Australia/Sydney", lat: -33.87, lng: 151.21, aliases: ["SYD", "AEST", "AEDT"] },
  { city: "Melbourne", country: "AU", flag: "🇦🇺", tz: "Australia/Melbourne", lat: -37.81, lng: 144.96, aliases: ["MEL"] },
  { city: "Brisbane", country: "AU", flag: "🇦🇺", tz: "Australia/Brisbane", lat: -27.47, lng: 153.03, aliases: ["BNE"] },
  { city: "Perth", country: "AU", flag: "🇦🇺", tz: "Australia/Perth", lat: -31.95, lng: 115.86, aliases: ["PER", "AWST"] },
  { city: "Auckland", country: "NZ", flag: "🇳🇿", tz: "Pacific/Auckland", lat: -36.85, lng: 174.76, aliases: ["AKL", "NZST", "NZDT"] },
  { city: "Wellington", country: "NZ", flag: "🇳🇿", tz: "Pacific/Auckland", lat: -41.29, lng: 174.78, aliases: ["WLG"] },

  // Unusual offsets — micro-precision zones
  { city: "Chatham Islands", country: "NZ", flag: "🇳🇿", tz: "Pacific/Chatham", lat: -43.88, lng: -176.52, aliases: ["CHAST"] },
  { city: "Lord Howe Island", country: "AU", flag: "🇦🇺", tz: "Australia/Lord_Howe", lat: -31.55, lng: 159.08, aliases: ["LHST"] },
  { city: "Yangon", country: "MM", flag: "🇲🇲", tz: "Asia/Yangon", lat: 16.87, lng: 96.20, aliases: ["RGN", "MMT"] },
  { city: "Adelaide", country: "AU", flag: "🇦🇺", tz: "Australia/Adelaide", lat: -34.93, lng: 138.60, aliases: ["ADL", "ACST"] },
  { city: "St. John's", country: "CA", flag: "🇨🇦", tz: "America/St_Johns", lat: 47.56, lng: -52.71, aliases: ["YYT", "NST", "NDT", "Newfoundland"] },
  { city: "Marquesas Islands", country: "PF", flag: "🇵🇫", tz: "Pacific/Marquesas", lat: -9.43, lng: -139.37, aliases: ["MART"] },
  { city: "Eucla", country: "AU", flag: "🇦🇺", tz: "Australia/Eucla", lat: -31.68, lng: 128.88, aliases: ["ACWST"] },
];

/**
 * Search cities by query string (name, alias, timezone, country)
 * @param {string} query
 * @param {number} limit
 * @returns {Array}
 */
function searchCities(query, limit = 12) {
  if (!query || query.length < 1) return [];
  const q = query.toLowerCase().trim();

  // Score-based search
  const scored = CITY_DATABASE.map(c => {
    let score = 0;
    const cityLower = c.city.toLowerCase();
    const tzLower = c.tz.toLowerCase();
    const countryLower = c.country.toLowerCase();

    // Exact city match
    if (cityLower === q) score += 100;
    // City starts with query
    else if (cityLower.startsWith(q)) score += 80;
    // City contains query
    else if (cityLower.includes(q)) score += 50;

    // Alias match
    if (c.aliases) {
      for (const alias of c.aliases) {
        const al = alias.toLowerCase();
        if (al === q) { score += 90; break; }
        if (al.startsWith(q)) { score += 70; break; }
        if (al.includes(q)) { score += 40; break; }
      }
    }

    // Timezone match
    if (tzLower.includes(q)) score += 30;

    // Country match
    if (countryLower === q) score += 25;

    // UTC offset match (e.g. "+5:45", "utc+5")
    if (q.match(/^[+-]?\d/) || q.startsWith('utc')) {
      try {
        const now = luxon.DateTime.now().setZone(c.tz);
        const offsetStr = now.toFormat('ZZ'); // e.g. "+05:30"
        if (offsetStr.includes(q.replace('utc', '').replace('UTC', ''))) score += 60;
      } catch(e) {}
    }

    return { ...c, score };
  }).filter(c => c.score > 0);

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

/**
 * Get the current UTC offset string for a timezone at a given date
 */
function getOffsetString(tz, date) {
  try {
    const dt = date
      ? luxon.DateTime.fromJSDate(date).setZone(tz)
      : luxon.DateTime.now().setZone(tz);
    return dt.toFormat('ZZZZ') + ' (UTC' + dt.toFormat('ZZ') + ')';
  } catch(e) {
    return '';
  }
}

/**
 * Get the abbreviated timezone name (e.g. "PST", "IST")
 */
function getTzAbbreviation(tz, date) {
  try {
    const dt = date
      ? luxon.DateTime.fromJSDate(date).setZone(tz)
      : luxon.DateTime.now().setZone(tz);
    return dt.toFormat('ZZZZ');
  } catch(e) {
    return '';
  }
}
