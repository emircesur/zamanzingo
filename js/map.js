/* ============================================================
   ZamanZingo — World Map Visualizer
   Canvas-based day/night terminator overlay with city markers
   Simplified world map using Natural Earth data outlines
   ============================================================ */

const WorldMap = (() => {
  const { DateTime } = luxon;
  let canvas, ctx;
  let canvasW, canvasH;
  let currentParticipants = [];
  let currentDate = new Date();
  let currentUtcHour = 12;

  // Simplified world coastline paths (optimized SVG-like coordinates)
  // Lat/Lng → pixel mapping: Equirectangular projection
  function latLngToXY(lat, lng) {
    const x = (lng + 180) / 360 * canvasW;
    const y = (90 - lat) / 180 * canvasH;
    return [x, y];
  }

  // Simplified continent outlines for drawing
  const CONTINENTS = [
    // North America (simplified)
    [[-130,55],[-125,60],[-120,60],[-115,55],[-110,50],[-105,48],[-100,49],[-95,49],[-90,48],[-85,45],[-82,42],[-78,42],[-75,45],[-68,47],[-65,44],[-70,42],[-75,35],[-80,32],[-82,25],[-82,28],[-85,30],[-88,30],[-90,29],[-94,29],[-97,26],[-100,22],[-105,20],[-110,23],[-115,30],[-120,34],[-123,38],[-125,42],[-125,48],[-130,55]],
    // South America
    [[-80,10],[-75,12],[-70,12],[-65,10],[-60,5],[-50,0],[-50,-5],[-45,-3],[-38,-5],[-35,-10],[-38,-15],[-40,-20],[-44,-23],[-48,-28],[-50,-30],[-52,-33],[-55,-35],[-58,-38],[-65,-40],[-68,-43],[-68,-50],[-72,-48],[-75,-45],[-72,-38],[-72,-30],[-70,-18],[-75,-15],[-78,-5],[-80,0],[-77,5],[-80,10]],
    // Europe
    [[-10,36],[-5,36],[0,38],[3,43],[0,45],[-5,44],[-10,44],[-10,39],[-8,37],[-10,36]],
    [[3,43],[5,44],[10,44],[15,43],[18,42],[20,40],[25,40],[28,41],[30,40],[27,37],[25,35],[22,35],[18,37],[15,38],[10,44],[5,44],[3,43]],
    [[-5,44],[0,45],[2,48],[5,48],[8,50],[5,55],[8,55],[12,55],[15,55],[18,58],[15,60],[12,58],[8,57],[5,58],[8,62],[5,60],[0,55],[-5,48],[-5,44]],
    [[8,55],[10,58],[12,55],[15,55],[18,55],[20,55],[25,55],[28,55],[30,60],[28,65],[25,70],[20,70],[15,70],[10,68],[5,62],[8,58],[8,55]],
    // Africa
    [[-15,12],[-18,15],[-15,20],[-12,24],[-8,28],[-5,32],[-2,35],[5,36],[10,37],[12,32],[15,30],[20,32],[25,32],[30,30],[33,28],[35,25],[38,18],[42,12],[45,10],[50,12],[43,5],[40,0],[42,-5],[40,-10],[38,-15],[35,-20],[33,-25],[30,-30],[28,-34],[22,-34],[18,-32],[15,-25],[12,-15],[10,-5],[8,5],[5,5],[2,4],[-2,5],[-8,5],[-12,6],[-15,12]],
    // Asia (very simplified)
    [[30,40],[35,42],[40,42],[45,40],[50,40],[55,42],[60,38],[65,40],[68,38],[72,35],[75,30],[78,28],[80,22],[85,22],[88,22],[92,20],[95,18],[100,15],[105,12],[108,15],[110,20],[115,22],[120,25],[125,30],[130,35],[135,38],[140,40],[142,45],[135,50],[130,55],[120,55],[110,50],[100,50],[90,55],[80,55],[70,55],[65,55],[60,60],[50,55],[45,48],[40,45],[35,42],[30,40]],
    // Australia
    [[115,-35],[118,-34],[120,-32],[125,-30],[130,-30],[133,-25],[135,-20],[138,-18],[140,-15],[142,-12],[145,-15],[148,-18],[150,-20],[152,-25],[153,-28],[152,-33],[148,-38],[145,-40],[140,-38],[135,-35],[130,-33],[125,-32],[120,-34],[115,-35]],
  ];

  /**
   * Calculate the sub-solar point (where the sun is directly overhead)
   * Based on date and time
   */
  function getSolarDeclination(date) {
    const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
    // Approximate solar declination
    return -23.44 * Math.cos(2 * Math.PI / 365 * (dayOfYear + 10));
  }

  function getSubSolarPoint(date) {
    const decl = getSolarDeclination(date);
    // Solar noon longitude based on UTC time
    const hours = date.getUTCHours() + date.getUTCMinutes() / 60;
    const lng = -(hours - 12) * 15; // 15 degrees per hour
    return { lat: decl, lng: ((lng + 180) % 360) - 180 };
  }

  /**
   * Check if a point is in night (sun below horizon)
   */
  function isNight(lat, lng, sunLat, sunLng) {
    const latRad = lat * Math.PI / 180;
    const lngRad = lng * Math.PI / 180;
    const sunLatRad = sunLat * Math.PI / 180;
    const sunLngRad = sunLng * Math.PI / 180;

    const cosZenith = Math.sin(latRad) * Math.sin(sunLatRad) +
                      Math.cos(latRad) * Math.cos(sunLatRad) * Math.cos(lngRad - sunLngRad);
    return cosZenith < 0;
  }

  function init() {
    canvas = document.getElementById('world-map-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    // Handle resize
    function resize() {
      const container = canvas.parentElement;
      const w = container.clientWidth;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = w * ratio;
      canvas.height = (w / 2) * ratio;
      canvas.style.width = w + 'px';
      canvas.style.height = (w / 2) + 'px';
      canvasW = canvas.width;
      canvasH = canvas.height;
      draw();
    }

    window.addEventListener('resize', resize);
    resize();
  }

  function draw() {
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, canvasW, canvasH);

    // Background (ocean)
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg-2').trim() || '#111827';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Grid lines
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border-subtle').trim() || '#232f44';
    ctx.lineWidth = 0.5;
    // Latitude lines
    for (let lat = -60; lat <= 60; lat += 30) {
      const [x1, y1] = latLngToXY(lat, -180);
      const [x2, y2] = latLngToXY(lat, 180);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    // Longitude lines
    for (let lng = -180; lng <= 180; lng += 30) {
      const [x1, y1] = latLngToXY(90, lng);
      const [x2, y2] = latLngToXY(-90, lng);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Draw continents
    const landColor = getComputedStyle(document.documentElement).getPropertyValue('--surface-3').trim() || '#283348';
    ctx.fillStyle = landColor;
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#2d3a50';
    ctx.lineWidth = 1;

    for (const continent of CONTINENTS) {
      ctx.beginPath();
      for (let i = 0; i < continent.length; i++) {
        const [x, y] = latLngToXY(continent[i][1], continent[i][0]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Night overlay
    drawNightOverlay();

    // Draw city markers
    drawCityMarkers();
  }

  function drawNightOverlay() {
    // Calculate night based on current slider time
    const baseDate = currentDate || new Date();
    const utcDate = new Date(baseDate);
    const h = Math.floor(currentUtcHour);
    const m = Math.round((currentUtcHour % 1) * 60);
    utcDate.setUTCHours(h, m, 0, 0);

    const sun = getSubSolarPoint(utcDate);

    // Draw night as semi-transparent overlay
    const imageData = ctx.getImageData(0, 0, canvasW, canvasH);
    const data = imageData.data;

    // Sample every 2 pixels for performance
    const step = 2;
    for (let py = 0; py < canvasH; py += step) {
      for (let px = 0; px < canvasW; px += step) {
        const lat = 90 - (py / canvasH) * 180;
        const lng = (px / canvasW) * 360 - 180;

        if (isNight(lat, lng, sun.lat, sun.lng)) {
          // Darken pixels in night zone
          for (let dy = 0; dy < step && py + dy < canvasH; dy++) {
            for (let dx = 0; dx < step && px + dx < canvasW; dx++) {
              const idx = ((py + dy) * canvasW + (px + dx)) * 4;
              data[idx] = Math.floor(data[idx] * 0.35);     // R
              data[idx + 1] = Math.floor(data[idx + 1] * 0.35); // G
              data[idx + 2] = Math.floor(data[idx + 2] * 0.45); // B (slight blue tint)
              data[idx + 3] = 255;
            }
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Draw terminator line
    ctx.strokeStyle = 'rgba(255, 200, 50, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let lng = -180; lng <= 180; lng += 1) {
      // Find latitude where sun angle = 0
      const lngRad = lng * Math.PI / 180;
      const sunLatRad = sun.lat * Math.PI / 180;
      const sunLngRad = sun.lng * Math.PI / 180;

      // cos(zenith) = sin(lat)*sin(decl) + cos(lat)*cos(decl)*cos(hour_angle) = 0
      // lat = atan(-cos(hour_angle) * cos(decl) / sin(decl)) -- simplified
      const hourAngle = lngRad - sunLngRad;
      const terminatorLat = Math.atan(-Math.cos(hourAngle) / Math.tan(sunLatRad)) * 180 / Math.PI;

      const [x, y] = latLngToXY(terminatorLat, lng);
      if (lng === -180) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Sun marker
    const [sx, sy] = latLngToXY(sun.lat, sun.lng);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawCityMarkers() {
    // Draw markers on canvas for each participant
    for (const p of currentParticipants) {
      const [x, y] = latLngToXY(p.lat, p.lng);

      // Determine if in night
      const baseDate = currentDate || new Date();
      const utcDate = new Date(baseDate);
      utcDate.setUTCHours(Math.floor(currentUtcHour), Math.round((currentUtcHour % 1) * 60), 0, 0);
      const sun = getSubSolarPoint(utcDate);
      const night = isNight(p.lat, p.lng, sun.lat, sun.lng);

      // Draw glow
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 16);
      if (night) {
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
        gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');
      } else {
        gradient.addColorStop(0, 'rgba(99, 102, 241, 0.4)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');
      }
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();

      // Marker dot
      ctx.fillStyle = night ? '#ef4444' : '#6366f1';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      const dt = DateTime.fromJSDate(utcDate).setZone(p.tz);
      const label = `${p.flag} ${p.city} ${dt.toFormat('HH:mm')}`;
      ctx.font = `${Math.max(10, canvasW / 100)}px Inter, sans-serif`;
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 3;
      ctx.strokeText(label, x + 10, y + 4);
      ctx.fillText(label, x + 10, y + 4);
    }
  }

  function update(participants, date, utcHour) {
    currentParticipants = participants;
    currentDate = date;
    currentUtcHour = utcHour;
    draw();
  }

  return { init, update, draw };
})();
