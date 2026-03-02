/* ============================================================
   ZamanZingo — Main Application Controller
   Ties all modules together: participants, heatmap, slider,
   health score, warnings, export, map, analytics, modals, URL state
   ============================================================ */

const App = (() => {
  const { DateTime } = luxon;

  // ---- State ----
  let participants = [];
  let meetingDate = new Date();
  let meetingUtcMinute = 9 * 60; // 9:00 UTC default
  let meetingDuration = 30;
  let recurringType = 'none';
  let activeTab = 'scheduler';

  // ---- DOM References ----
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ---- Init ----
  function init() {
    // Set date picker to today
    const dateInput = $('#meeting-date');
    if (dateInput) {
      dateInput.value = DateTime.now().toFormat('yyyy-MM-dd');
      meetingDate = new Date(dateInput.value + 'T12:00:00');
    }

    // Load from URL hash or localStorage
    loadState();

    // If no participants from state, add user's local timezone
    if (participants.length === 0) {
      addLocalTimezone();
    }

    // Bind events
    bindEvents();

    // Initial render
    renderAll();

    // Init map
    WorldMap.init();

    // Check holidays async
    checkHolidays();

    // Clock drift check
    checkClockDrift();

    // Update live clocks every second
    setInterval(updateLiveClocks, 1000);
  }

  function addLocalTimezone() {
    try {
      const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const found = CITY_DATABASE.find(c => c.tz === localTz);
      if (found) {
        addParticipant(found);
      } else {
        // Create a custom entry for the user's timezone
        addParticipant({
          city: localTz.split('/').pop().replace(/_/g, ' '),
          country: '',
          flag: '📍',
          tz: localTz,
          lat: 0,
          lng: 0,
          aliases: []
        });
      }
    } catch (e) {
      // Fallback to UTC
    }
  }

  // ---- Participants ----
  function addParticipant(cityData) {
    // Don't add duplicates
    if (participants.some(p => p.tz === cityData.tz && p.city === cityData.city)) return;

    participants.push({
      ...cityData,
      customStart: undefined,
      customEnd: undefined,
      sleepStartH: 23,
      sleepStartM: 0,
      sleepEndH: 7,
      sleepEndM: 0,
      availMode: 'sleep' // 'sleep' (open avail minus sleep) or 'work' (legacy work hours)
    });

    saveState();
    renderAll();
  }

  function removeParticipant(index) {
    participants.splice(index, 1);
    saveState();
    renderAll();
  }

  function updateParticipantHours(index, start, end) {
    participants[index].customStart = start;
    participants[index].customEnd = end;
    participants[index].availMode = 'work';
    saveState();
    renderAll();
  }

  function updateParticipantSleep(index, sleepStartH, sleepStartM, sleepEndH, sleepEndM) {
    participants[index].sleepStartH = sleepStartH;
    participants[index].sleepStartM = sleepStartM;
    participants[index].sleepEndH = sleepEndH;
    participants[index].sleepEndM = sleepEndM;
    participants[index].availMode = 'sleep';
    saveState();
    renderAll();
  }

  // ---- Rendering ----
  function renderAll() {
    renderParticipants();
    renderHeatmap();
    renderTimeSlider();
    renderMeetingTimeDisplay();
    renderHealthScore();
    renderWarnings();
    updatePermalink();
    renderAnalytics();
    updateParticipantCount();
    updateQuickAddStates();

    // Update map if visible
    if (activeTab === 'globe') {
      const utcHour = meetingUtcMinute / 60;
      WorldMap.update(participants, meetingDate, utcHour);
    }
  }

  function updateParticipantCount() {
    const badge = $('#participant-count');
    if (badge) {
      badge.textContent = participants.length > 0 ? participants.length : '';
    }
  }

  function updateQuickAddStates() {
    document.querySelectorAll('.quick-add-btn').forEach(btn => {
      const cityName = btn.dataset.city;
      const found = CITY_DATABASE.find(c => c.city === cityName || c.aliases?.some(a => a === cityName));
      const isAdded = found && participants.some(p => p.tz === found.tz && p.city === found.city);
      btn.classList.toggle('added', !!isAdded);
    });
  }

  function renderParticipants() {
    const container = $('#participants-list');
    if (!container) return;
    container.innerHTML = '';

    participants.forEach((p, idx) => {
      const card = document.createElement('div');
      card.className = 'participant-card';

      const now = DateTime.now().setZone(p.tz);
      const offset = now.toFormat('ZZ');
      const abbr = now.toFormat('ZZZZ');

      // Availability display
      let availLine = '';
      if (p.availMode === 'sleep' && p.sleepStartH !== undefined) {
        const ss = `${String(p.sleepStartH).padStart(2,'0')}:${String(p.sleepStartM || 0).padStart(2,'0')}`;
        const se = `${String(p.sleepEndH).padStart(2,'0')}:${String(p.sleepEndM || 0).padStart(2,'0')}`;
        availLine = `<div class="participant-avail"><span class="avail-tag sleep-tag">😴 ${ss}–${se}</span></div>`;
      } else if (p.customStart !== undefined) {
        availLine = `<div class="participant-avail"><span class="avail-tag work-tag">💼 ${p.customStart}:00–${p.customEnd}:00</span></div>`;
      }

      card.innerHTML = `
        <span class="flag">${p.flag}</span>
        <div class="participant-info">
          <div class="participant-city">${p.city}</div>
          <div class="participant-time" data-tz="${p.tz}">${now.toFormat('HH:mm:ss')}</div>
          <div class="participant-offset">${abbr} (UTC${offset})</div>
          ${availLine}
        </div>
        <button class="participant-settings-btn" data-idx="${idx}" title="Configure availability">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
        <button class="participant-remove" data-idx="${idx}" title="Remove">&times;</button>
      `;

      container.appendChild(card);
    });

    // Bind remove buttons
    container.querySelectorAll('.participant-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.idx);
        removeParticipant(idx);
      });
    });

    // Bind settings buttons
    container.querySelectorAll('.participant-settings-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.idx);
        showCustomHoursPopover(e.currentTarget, idx);
      });
    });
  }

  function showCustomHoursPopover(anchor, idx) {
    // Remove any existing popover
    document.querySelectorAll('.custom-hours-popover').forEach(p => p.remove());

    const p = participants[idx];
    const isSleepMode = p.availMode === 'sleep' || p.availMode === undefined;
    const popover = document.createElement('div');
    popover.className = 'custom-hours-popover';

    const sleepStartVal = `${String(p.sleepStartH ?? 23).padStart(2,'0')}:${String(p.sleepStartM ?? 0).padStart(2,'0')}`;
    const sleepEndVal = `${String(p.sleepEndH ?? 7).padStart(2,'0')}:${String(p.sleepEndM ?? 0).padStart(2,'0')}`;
    const workStartVal = `${String(p.customStart || 9).padStart(2,'0')}:00`;
    const workEndVal = `${String(p.customEnd || 17).padStart(2,'0')}:00`;

    popover.innerHTML = `
      <div class="popover-tabs">
        <button class="popover-tab ${isSleepMode ? 'active' : ''}" data-mode="sleep">😴 Sleep Hours</button>
        <button class="popover-tab ${!isSleepMode ? 'active' : ''}" data-mode="work">💼 Work Hours</button>
      </div>

      <div class="popover-mode-panel ${isSleepMode ? '' : 'hidden'}" data-panel="sleep">
        <p class="popover-hint">Set when this person sleeps. Everything else is available.</p>
        <div class="popover-presets">
          <button class="preset-btn" data-ss="23:00" data-se="07:00">Standard</button>
          <button class="preset-btn" data-ss="22:00" data-se="06:00">Early Bird</button>
          <button class="preset-btn" data-ss="01:00" data-se="09:00">Night Owl</button>
          <button class="preset-btn" data-ss="00:00" data-se="08:00">Late Riser</button>
        </div>
        <label>Sleep Start</label>
        <input type="time" id="sleep-start" value="${sleepStartVal}" step="300" />
        <label>Wake Up</label>
        <input type="time" id="sleep-end" value="${sleepEndVal}" step="300" />
        <div class="sleep-duration-display" id="sleep-duration"></div>
      </div>

      <div class="popover-mode-panel ${!isSleepMode ? '' : 'hidden'}" data-panel="work">
        <p class="popover-hint">Set fixed work hours (legacy mode).</p>
        <label>Work Start</label>
        <input type="time" id="custom-start" value="${workStartVal}" step="300" />
        <label>Work End</label>
        <input type="time" id="custom-end" value="${workEndVal}" step="300" />
      </div>

      <button class="btn btn-accent" style="width:100%;margin-top:8px;" id="save-custom-hours">Save</button>
      <button class="btn btn-secondary" style="width:100%;margin-top:4px;" id="reset-custom-hours">Reset to Default</button>
    `;

    anchor.parentElement.style.position = 'relative';
    anchor.parentElement.appendChild(popover);

    // Tab switching
    popover.querySelectorAll('.popover-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        popover.querySelectorAll('.popover-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const mode = tab.dataset.mode;
        popover.querySelectorAll('.popover-mode-panel').forEach(panel => {
          panel.classList.toggle('hidden', panel.dataset.panel !== mode);
        });
      });
    });

    // Presets
    popover.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const [ssH, ssM] = btn.dataset.ss.split(':').map(Number);
        const [seH, seM] = btn.dataset.se.split(':').map(Number);
        popover.querySelector('#sleep-start').value = btn.dataset.ss;
        popover.querySelector('#sleep-end').value = btn.dataset.se;
        updateSleepDuration();
      });
    });

    // Sleep duration display
    function updateSleepDuration() {
      const ssVal = popover.querySelector('#sleep-start')?.value;
      const seVal = popover.querySelector('#sleep-end')?.value;
      const durationEl = popover.querySelector('#sleep-duration');
      if (ssVal && seVal && durationEl) {
        const [ssH, ssM] = ssVal.split(':').map(Number);
        const [seH, seM] = seVal.split(':').map(Number);
        const startMin = ssH * 60 + ssM;
        const endMin = seH * 60 + seM;
        const dur = startMin <= endMin ? (endMin - startMin) : (1440 - startMin + endMin);
        const hrs = Math.floor(dur / 60);
        const mins = dur % 60;
        durationEl.textContent = `Sleep duration: ${hrs}h ${mins > 0 ? mins + 'm' : ''} · Available: ${24 - hrs}h ${mins > 0 ? (60 - mins) + 'm' : ''}`;
      }
    }

    popover.querySelector('#sleep-start')?.addEventListener('input', updateSleepDuration);
    popover.querySelector('#sleep-end')?.addEventListener('input', updateSleepDuration);
    updateSleepDuration();

    popover.querySelector('#save-custom-hours').addEventListener('click', () => {
      const activeTab = popover.querySelector('.popover-tab.active')?.dataset.mode;
      if (activeTab === 'sleep') {
        const ssVal = popover.querySelector('#sleep-start').value;
        const seVal = popover.querySelector('#sleep-end').value;
        const [ssH, ssM] = ssVal.split(':').map(Number);
        const [seH, seM] = seVal.split(':').map(Number);
        updateParticipantSleep(idx, ssH, ssM, seH, seM);
      } else {
        const startVal = popover.querySelector('#custom-start').value;
        const endVal = popover.querySelector('#custom-end').value;
        const startH = parseInt(startVal.split(':')[0]);
        const endH = parseInt(endVal.split(':')[0]);
        updateParticipantHours(idx, startH, endH);
      }
      popover.remove();
    });

    popover.querySelector('#reset-custom-hours').addEventListener('click', () => {
      updateParticipantSleep(idx, 23, 0, 7, 0);
      popover.remove();
    });

    // Close on click outside
    setTimeout(() => {
      document.addEventListener('click', function closer(e) {
        if (!popover.contains(e.target) && e.target !== anchor) {
          popover.remove();
          document.removeEventListener('click', closer);
        }
      });
    }, 10);
  }

  function renderHeatmap() {
    HeatmapRenderer.setMeetingStart(meetingUtcMinute);
    HeatmapRenderer.setMeetingDuration(meetingDuration);
    HeatmapRenderer.render(participants, meetingDate);
  }

  function renderTimeSlider() {
    HeatmapRenderer.setMeetingStart(meetingUtcMinute);
    HeatmapRenderer.setMeetingDuration(meetingDuration);
    HeatmapRenderer.initSlider(participants, meetingDate, (startMin, durMin) => {
      meetingUtcMinute = startMin;
      renderMeetingTimeDisplay();
      renderHealthScore();
      HeatmapRenderer.render(participants, meetingDate);
      renderWarnings();
      updatePermalink();

      if (activeTab === 'globe') {
        WorldMap.update(participants, meetingDate, meetingUtcMinute / 60);
      }
    });
  }

  function renderMeetingTimeDisplay() {
    const container = $('#meeting-time-display');
    if (!container) return;
    container.innerHTML = '';

    if (!participants.length) return;

    const utcHour = meetingUtcMinute / 60;
    const utcDate = DateTime.fromJSDate(meetingDate)
      .toUTC()
      .set({ hour: Math.floor(utcHour), minute: Math.round((utcHour % 1) * 60), second: 0 });

    participants.forEach(p => {
      const local = utcDate.setZone(p.tz);
      const sc = ZingoEngine.getSleepConfig(p);
      const cls = ZingoEngine.classifyHour(local.hour, p.customStart, p.customEnd, sc);

      const badge = document.createElement('span');
      badge.className = `time-badge ${cls === 'sleep' ? 'danger' : cls === 'shoulder' ? 'warning' : ''}`;
      badge.innerHTML = `<span class="flag">${p.flag}</span>${p.city}: <strong>${local.toFormat('HH:mm')}</strong> ${local.toFormat('ZZZZ')}`;
      container.appendChild(badge);
    });
  }

  function renderHealthScore() {
    const utcHour = meetingUtcMinute / 60;
    const score = ZingoEngine.calculateHealthScore(utcHour, participants, meetingDate);

    // Update ring
    const ring = $('#health-ring-progress');
    const valueEl = $('#health-score-value');
    if (ring && valueEl) {
      const circumference = 2 * Math.PI * 54; // r=54
      const offset = circumference - (score / 100) * circumference;
      ring.style.strokeDashoffset = offset;

      // Color based on score
      let color;
      if (score >= 75) color = 'var(--green)';
      else if (score >= 50) color = 'var(--yellow)';
      else if (score >= 25) color = 'var(--orange)';
      else color = 'var(--red)';
      ring.style.stroke = color;

      valueEl.textContent = score;
      valueEl.style.color = color;
    }

    // Health details
    const detailsEl = $('#health-details');
    if (detailsEl && participants.length) {
      const utcDate = DateTime.fromJSDate(meetingDate)
        .toUTC()
        .set({ hour: Math.floor(utcHour), minute: Math.round((utcHour % 1) * 60), second: 0 });

      let html = '';
      participants.forEach(p => {
        const local = utcDate.setZone(p.tz);
        const misery = ZingoEngine.getMiseryForHour(local.hour, p.customStart, p.customEnd, ZingoEngine.getSleepConfig(p));
        const pScore = 100 - misery;
        let color;
        if (pScore >= 75) color = 'var(--green)';
        else if (pScore >= 50) color = 'var(--yellow)';
        else if (pScore >= 25) color = 'var(--orange)';
        else color = 'var(--red)';

        const emoji = pScore >= 75 ? '😊' : pScore >= 50 ? '😐' : pScore >= 25 ? '😕' : '😴';

        html += `
          <div class="health-detail">
            <span class="detail-icon">${emoji}</span>
            <span>${p.flag} ${p.city} (${local.toFormat('HH:mm')})</span>
            <div class="detail-bar"><div class="detail-bar-fill" style="width:${pScore}%;background:${color}"></div></div>
            <span style="font-family:var(--mono);font-size:0.75rem;width:28px;text-align:right;">${pScore}</span>
          </div>
        `;
      });

      // Overlap hours count
      const overlapCount = ZingoEngine.getWorkOverlapCount(participants, meetingDate);
      html += `<div style="margin-top:10px;font-size:0.8rem;color:var(--text-2);">
        📊 Work hours overlap: <strong>${overlapCount}h</strong> out of 8h possible
      </div>`;

      detailsEl.innerHTML = html;
    }
  }

  async function renderWarnings() {
    const panel = $('#warnings-panel');
    const list = $('#warnings-list');
    if (!panel || !list) return;

    const warnings = [];
    const utcHour = meetingUtcMinute / 60;

    // Buffer warnings
    const bufferWarns = ZingoEngine.checkBufferWarnings(utcHour, meetingDuration, participants, meetingDate);
    bufferWarns.forEach(w => {
      warnings.push({ type: 'buffer', icon: '⏰', message: w.message });
    });

    // DST cliff detection (check +/- 4 weeks)
    if (recurringType !== 'none') {
      const futureDate = new Date(meetingDate);
      futureDate.setDate(futureDate.getDate() + 90);
      const dstChanges = ZingoEngine.detectDSTChanges(participants, meetingDate, futureDate);
      dstChanges.forEach(c => {
        warnings.push({
          type: 'dst',
          icon: '🕐',
          message: `${c.flag} ${c.city} will ${c.direction} on ${c.changeDate} (UTC${c.oldOffset} → UTC${c.newOffset}). Your recurring meeting time will shift!`
        });
      });

      const cliffs = ZingoEngine.detectDSTCliff(participants, meetingDate);
      cliffs.forEach(c => {
        warnings.push({
          type: 'dst',
          icon: '⚠️',
          message: `Week of ${c.weekOf}: ${c.message}`
        });
      });
    }

    // Holiday warnings
    const dateStr = DateTime.fromJSDate(meetingDate).toFormat('yyyy-MM-dd');
    const countryCodes = [...new Set(participants.map(p => p.country).filter(Boolean))];
    if (countryCodes.length) {
      try {
        const holidays = await HolidayChecker.checkHolidays(dateStr, countryCodes);
        holidays.forEach(h => {
          const p = participants.find(p => p.country === h.countryCode);
          warnings.push({
            type: 'holiday',
            icon: '🎉',
            message: `It's a public holiday in ${p?.flag || ''} ${h.countryCode}: ${h.name}`
          });
        });
      } catch (e) { /* fail silently */ }
    }

    if (warnings.length) {
      panel.classList.remove('hidden');
      list.innerHTML = warnings.map(w =>
        `<div class="warning-item ${w.type}"><span class="warning-icon">${w.icon}</span><span>${w.message}</span></div>`
      ).join('');
    } else {
      panel.classList.add('hidden');
    }
  }

  function renderAnalytics() {
    const statsEl = $('#overlap-stats-table');
    const equityEl = $('#rotational-equity');
    if (!statsEl) return;

    if (participants.length < 2) {
      statsEl.innerHTML = '<p style="color:var(--text-3);padding:20px;">Add at least 2 participants to see analytics.</p>';
      if (equityEl) equityEl.innerHTML = '';
      return;
    }

    // Overlap statistics table
    const stats = ZingoEngine.getOverlapStats(participants, meetingDate, meetingDuration);
    const workOverlap = ZingoEngine.getWorkOverlapCount(participants, meetingDate);

    let html = `
      <table class="stats-table">
        <thead><tr>
          <th>Metric</th>
          <th>Value</th>
        </tr></thead>
        <tbody>
          <tr><td>Work Hours Overlap</td><td><strong>${workOverlap}h</strong></td></tr>
          <tr><td>Best Time (UTC)</td><td><strong>${String(Math.floor(stats.bestStart)).padStart(2,'0')}:${String(Math.round((stats.bestStart % 1) * 60)).padStart(2,'0')}</strong></td></tr>
          <tr><td>Best Health Score</td><td><strong>${stats.bestScore}/100</strong></td></tr>
          <tr><td>Participants</td><td>${participants.map(p => p.flag).join(' ')} (${participants.length})</td></tr>
          <tr><td>Meeting Duration</td><td>${meetingDuration} minutes</td></tr>
          <tr><td>Date</td><td>${DateTime.fromJSDate(meetingDate).toFormat('cccc, LLL dd yyyy')}</td></tr>
        </tbody>
      </table>
    `;

    // Per-participant breakdown
    html += `
      <h4 style="margin-top:16px;font-size:0.875rem;">Per-Participant Breakdown</h4>
      <table class="stats-table">
        <thead><tr>
          <th>Participant</th>
          <th>Best Local Time</th>
          <th>UTC Offset</th>
          <th>Work Hours</th>
        </tr></thead>
        <tbody>
    `;

    if (stats.bestSlot) {
      stats.bestSlot.localTimes.forEach(lt => {
        html += `<tr>
          <td>${lt.flag} ${lt.city}</td>
          <td style="font-family:var(--mono)">${lt.time} ${lt.abbreviation}</td>
          <td style="font-family:var(--mono)">UTC${lt.offset}</td>
          <td><span style="color:var(--${lt.classification === 'work' ? 'green' : lt.classification === 'shoulder' ? 'yellow' : 'red'})">${lt.classification}</span></td>
        </tr>`;
      });
    }

    html += '</tbody></table>';
    statsEl.innerHTML = html;

    // Rotational equity
    if (equityEl) {
      const equity = ZingoEngine.getRotationalEquity(participants, meetingUtcMinute / 60, meetingDate);
      if (equity) {
        equityEl.innerHTML = `
          <div class="equity-card">
            <h4>🔄 Rotational Equity Suggestion</h4>
            <p style="font-size:0.8125rem;color:var(--text-2);line-height:1.6;">${equity.suggestion}</p>
            <div style="margin-top:8px;font-size:0.8rem;">
              <strong>Current burden ranking:</strong>
              ${equity.ranked.map(r => `<span style="margin-right:8px;">${r.flag} ${r.city} (${r.localTime}, misery: ${r.misery})</span>`).join('')}
            </div>
          </div>
        `;
      } else {
        equityEl.innerHTML = '';
      }
    }
  }

  function updatePermalink() {
    const input = $('#permalink-input');
    if (!input) return;

    const dateStr = DateTime.fromJSDate(meetingDate).toFormat('yyyy-MM-dd');
    const hash = ExportManager.encodePermalink(participants, meetingUtcMinute, meetingDuration, dateStr);
    const url = window.location.origin + window.location.pathname + hash;
    input.value = url;

    // Update browser URL silently
    history.replaceState(null, '', hash);
  }

  function updateLiveClocks() {
    document.querySelectorAll('.participant-time[data-tz]').forEach(el => {
      const tz = el.dataset.tz;
      try {
        el.textContent = DateTime.now().setZone(tz).toFormat('HH:mm:ss');
      } catch (e) {}
    });
  }

  // ---- Search & Dropdown ----
  function bindSearch() {
    const input = $('#city-search');
    const dropdown = $('#city-dropdown');
    if (!input || !dropdown) return;

    let debounceTimer;

    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const q = input.value.trim();
        if (q.length < 1) {
          dropdown.classList.add('hidden');
          return;
        }

        const results = searchCities(q);
        if (!results.length) {
          dropdown.classList.add('hidden');
          return;
        }

        dropdown.innerHTML = results.map(c => `
          <div class="city-option" data-city="${c.city}" data-tz="${c.tz}">
            <span class="flag">${c.flag}</span>
            <span class="city-name">${c.city}, ${c.country}</span>
            <span class="city-tz">${c.tz.split('/').pop().replace(/_/g, ' ')}</span>
          </div>
        `).join('');

        dropdown.classList.remove('hidden');

        dropdown.querySelectorAll('.city-option').forEach(opt => {
          opt.addEventListener('click', () => {
            const cityName = opt.dataset.city;
            const tz = opt.dataset.tz;
            const found = CITY_DATABASE.find(c => c.city === cityName && c.tz === tz);
            if (found) addParticipant(found);
            input.value = '';
            dropdown.classList.add('hidden');
          });
        });
      }, 150);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.classList.add('hidden');
        input.blur();
      }
      if (e.key === 'Enter') {
        const firstOpt = dropdown.querySelector('.city-option');
        if (firstOpt) firstOpt.click();
      }
    });

    // Close dropdown on click outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrapper')) {
        dropdown.classList.add('hidden');
      }
    });
  }

  // ---- Events ----
  function bindEvents() {
    bindSearch();

    // Tab navigation
    $$('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        $$('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        $$('.tab-content').forEach(t => t.classList.remove('active'));
        $(`#tab-${tab}`).classList.add('active');
        activeTab = tab;

        if (tab === 'globe') {
          setTimeout(() => {
            WorldMap.init();
            WorldMap.update(participants, meetingDate, meetingUtcMinute / 60);
          }, 50);
        }
      });
    });

    // Date picker
    const dateInput = $('#meeting-date');
    if (dateInput) {
      dateInput.addEventListener('change', () => {
        meetingDate = new Date(dateInput.value + 'T12:00:00');
        renderAll();
        checkHolidays();
      });
    }

    // Duration select
    const durSelect = $('#meeting-duration');
    if (durSelect) {
      durSelect.addEventListener('change', () => {
        meetingDuration = parseInt(durSelect.value);
        HeatmapRenderer.setMeetingDuration(meetingDuration);
        renderAll();
      });
    }

    // Recurring select
    const recurSelect = $('#meeting-recurring');
    if (recurSelect) {
      recurSelect.addEventListener('change', () => {
        recurringType = recurSelect.value;
        renderWarnings();
      });
    }

    // Theme toggle
    const themeBtn = $('#btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('zingo-theme', next);

        // Redraw map with new colors
        if (activeTab === 'globe') {
          setTimeout(() => WorldMap.draw(), 50);
        }
      });
    }

    // Load saved theme
    const savedTheme = localStorage.getItem('zingo-theme');
    if (savedTheme) {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }

    // Suggest Best Time button
    const suggestBtn = $('#btn-suggest');
    if (suggestBtn) {
      suggestBtn.addEventListener('click', () => showSuggestionModal());
    }

    // Find the Gap button
    const gapBtn = $('#btn-find-gap');
    if (gapBtn) {
      gapBtn.addEventListener('click', () => showGapModal());
    }

    // Export buttons
    $('#btn-copy-slack')?.addEventListener('click', async () => {
      const utcHour = meetingUtcMinute / 60;
      const score = ZingoEngine.calculateHealthScore(utcHour, participants, meetingDate);
      const text = ExportManager.formatForSlack(participants, meetingDate, utcHour, meetingDuration, score);
      const ok = await ExportManager.copyToClipboard(text);
      showToast(ok ? 'Copied Slack/Teams format to clipboard!' : 'Failed to copy', ok ? 'success' : 'error');
    });

    $('#btn-copy-natural')?.addEventListener('click', async () => {
      const text = ExportManager.formatHumanSummary(participants, meetingDate, meetingUtcMinute / 60, meetingDuration);
      const ok = await ExportManager.copyToClipboard(text);
      showToast(ok ? 'Copied human summary to clipboard!' : 'Failed to copy', ok ? 'success' : 'error');

      const preview = $('#export-preview');
      if (preview) {
        preview.textContent = text;
        preview.classList.remove('hidden');
      }
    });

    $('#btn-download-ics')?.addEventListener('click', () => {
      ExportManager.downloadICS(participants, meetingDate, meetingUtcMinute / 60, meetingDuration, 'Global Team Meeting');
      showToast('Downloaded .ics file!', 'success');
    });

    $('#btn-gcal')?.addEventListener('click', () => {
      const url = ExportManager.getGoogleCalendarURL(participants, meetingDate, meetingUtcMinute / 60, meetingDuration, 'Global Team Meeting');
      window.open(url, '_blank');
    });

    // Copy permalink
    $('#btn-copy-link')?.addEventListener('click', async () => {
      const input = $('#permalink-input');
      if (input) {
        const ok = await ExportManager.copyToClipboard(input.value);
        showToast(ok ? 'Permalink copied!' : 'Failed to copy', ok ? 'success' : 'error');
      }
    });

    // Modal close buttons
    $$('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.closest('.modal').classList.add('hidden');
      });
    });
    $$('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', () => {
        bd.closest('.modal').classList.add('hidden');
      });
    });

    // Hash change
    window.addEventListener('hashchange', () => loadFromHash());

    // Quick-add buttons
    $$('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cityName = btn.dataset.city;
        const found = CITY_DATABASE.find(c => c.city === cityName || c.aliases?.some(a => a === cityName));
        if (found) {
          addParticipant(found);
          updateQuickAddStates();
        }
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Don't fire when typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        if (e.key === 'Escape') e.target.blur();
        return;
      }

      switch (e.key) {
        case '/':
          e.preventDefault();
          $('#city-search')?.focus();
          break;
        case 's':
        case 'S':
          if (!e.ctrlKey && !e.metaKey) showSuggestionModal();
          break;
        case 'g':
        case 'G':
          if (!e.ctrlKey && !e.metaKey) showGapModal();
          break;
        case 't':
        case 'T':
          if (!e.ctrlKey && !e.metaKey) $('#btn-theme')?.click();
          break;
        case '1':
          $$('.nav-btn')[0]?.click();
          break;
        case '2':
          $$('.nav-btn')[1]?.click();
          break;
        case '3':
          $$('.nav-btn')[2]?.click();
          break;
        case '?':
          const shortcutsModal = $('#shortcuts-modal');
          if (shortcutsModal) shortcutsModal.classList.toggle('hidden');
          break;
        case 'Escape':
          $$('.modal').forEach(m => m.classList.add('hidden'));
          break;
      }
    });

    // Auto dark mode based on system preference
    if (!localStorage.getItem('zingo-theme')) {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    }
  }

  // ---- Modals ----
  function showSuggestionModal() {
    if (participants.length < 2) {
      showToast('Add at least 2 participants to get suggestions', 'info');
      return;
    }

    const modal = $('#suggestion-modal');
    const results = $('#suggestion-results');
    if (!modal || !results) return;

    const suggestions = ZingoEngine.suggestBestTimes(participants, meetingDate, meetingDuration, 5);

    results.innerHTML = suggestions.map(slot => {
      const utcTime = `${String(Math.floor(slot.utcHour)).padStart(2, '0')}:${String(Math.round((slot.utcHour % 1) * 60)).padStart(2, '0')} UTC`;
      const scoreClass = slot.score >= 75 ? 'excellent' : slot.score >= 50 ? 'good' : 'poor';
      const scoreLabel = slot.score >= 75 ? '✅ Excellent' : slot.score >= 50 ? '⚠️ Good' : '🔴 Poor';

      return `
        <div class="suggestion-card" data-utc-minute="${slot.utcMinute}">
          <div class="suggest-time">${utcTime}</div>
          <span class="suggest-score ${scoreClass}">${scoreLabel} (${slot.score}/100)</span>
          <div class="suggest-details">
            ${slot.localTimes.map(lt => `${lt.flag} ${lt.city}: <strong>${lt.time}</strong> ${lt.abbreviation}`).join(' · ')}
          </div>
        </div>
      `;
    }).join('');

    // Click to apply
    results.querySelectorAll('.suggestion-card').forEach(card => {
      card.addEventListener('click', () => {
        meetingUtcMinute = parseInt(card.dataset.utcMinute);
        HeatmapRenderer.setMeetingStart(meetingUtcMinute);
        renderAll();
        modal.classList.add('hidden');
        showToast('Meeting time applied!', 'success');
      });
    });

    modal.classList.remove('hidden');
  }

  function showGapModal() {
    if (participants.length < 2) {
      showToast('Add at least 2 participants to find gaps', 'info');
      return;
    }

    const modal = $('#gap-modal');
    const results = $('#gap-results');
    if (!modal || !results) return;

    const gaps = ZingoEngine.findTheGap(participants, meetingDate, 7, meetingDuration);

    if (!gaps.length) {
      results.innerHTML = '<p style="color:var(--text-3);">No suitable meeting windows found in the next 7 days.</p>';
    } else {
      results.innerHTML = gaps.map(gap => {
        const scoreClass = gap.score >= 75 ? 'excellent' : gap.score >= 50 ? 'good' : 'poor';
        const scoreLabel = gap.score >= 75 ? '✅ Excellent' : gap.score >= 50 ? '⚠️ Good' : '🔴 Poor';

        return `
          <div class="suggestion-card" data-date="${gap.date.toISOString()}" data-utc-minute="${gap.slot.utcMinute}">
            <div class="gap-day-header">${gap.dateStr}</div>
            <div class="suggest-time">${String(Math.floor(gap.slot.utcHour)).padStart(2, '0')}:${String(Math.round((gap.slot.utcHour % 1) * 60)).padStart(2, '0')} UTC</div>
            <span class="suggest-score ${scoreClass}">${scoreLabel} (${gap.score}/100)</span>
            <div class="suggest-details">
              ${gap.slot.localTimes.map(lt => `${lt.flag} ${lt.city}: <strong>${lt.time}</strong>`).join(' · ')}
            </div>
          </div>
        `;
      }).join('');

      // Click to apply
      results.querySelectorAll('.suggestion-card').forEach(card => {
        card.addEventListener('click', () => {
          const dateStr = card.dataset.date;
          meetingDate = new Date(dateStr);
          meetingUtcMinute = parseInt(card.dataset.utcMinute);

          const dateInput = $('#meeting-date');
          if (dateInput) dateInput.value = DateTime.fromJSDate(meetingDate).toFormat('yyyy-MM-dd');

          HeatmapRenderer.setMeetingStart(meetingUtcMinute);
          renderAll();
          modal.classList.add('hidden');
          showToast('Meeting time & date applied!', 'success');
        });
      });
    }

    modal.classList.remove('hidden');
  }

  // ---- Holiday Check ----
  async function checkHolidays() {
    // Trigger warning re-render which includes holiday checks
    await renderWarnings();
  }

  // ---- Clock Drift Check ----
  async function checkClockDrift() {
    try {
      const before = Date.now();
      const resp = await fetch('https://worldtimeapi.org/api/ip', { signal: AbortSignal.timeout(5000) });
      const after = Date.now();
      const data = await resp.json();
      const serverTime = new Date(data.utc_datetime).getTime();
      const roundTrip = after - before;
      const localTime = before + roundTrip / 2;
      const drift = Math.abs(serverTime - localTime);

      if (drift > 30000) { // More than 30 seconds off
        const panel = $('#warnings-panel');
        const list = $('#warnings-list');
        if (panel && list) {
          panel.classList.remove('hidden');
          const item = document.createElement('div');
          item.className = 'warning-item clock';
          item.innerHTML = `<span class="warning-icon">🕰️</span><span>Your system clock appears to be off by ~${Math.round(drift / 1000)} seconds. Time calculations may be inaccurate.</span>`;
          list.prepend(item);
        }
      }
    } catch (e) {
      // Fail silently — this is a nice-to-have
    }
  }

  // ---- State Persistence ----
  function saveState() {
    const state = {
      participants: participants.map(p => ({
        city: p.city, country: p.country, flag: p.flag,
        tz: p.tz, lat: p.lat, lng: p.lng,
        customStart: p.customStart, customEnd: p.customEnd,
        sleepStartH: p.sleepStartH, sleepStartM: p.sleepStartM,
        sleepEndH: p.sleepEndH, sleepEndM: p.sleepEndM,
        availMode: p.availMode
      })),
      meetingUtcMinute,
      meetingDuration,
      recurringType
    };
    try {
      localStorage.setItem('zingo-state', JSON.stringify(state));
    } catch (e) {}
  }

  function loadState() {
    // Try URL hash first
    if (window.location.hash) {
      const hashState = ExportManager.decodePermalink(window.location.hash);
      if (hashState && hashState.cities.length) {
        participants = hashState.cities.map(c => ({
          ...c,
          customStart: undefined,
          customEnd: undefined
        }));

        // Apply custom hours
        if (hashState.customHoursMap) {
          participants.forEach(p => {
            const key = p.city.toLowerCase();
            if (hashState.customHoursMap[key]) {
              p.customStart = hashState.customHoursMap[key].start;
              p.customEnd = hashState.customHoursMap[key].end;
            }
          });
        }

        meetingUtcMinute = hashState.utcMinute || 540;
        meetingDuration = hashState.durationMinutes || 30;
        if (hashState.dateStr) {
          meetingDate = new Date(hashState.dateStr + 'T12:00:00');
          const dateInput = $('#meeting-date');
          if (dateInput) dateInput.value = hashState.dateStr;
        }
        const durSelect = $('#meeting-duration');
        if (durSelect) durSelect.value = String(meetingDuration);
        return;
      }
    }

    // Try localStorage
    try {
      const saved = localStorage.getItem('zingo-state');
      if (saved) {
        const state = JSON.parse(saved);
        if (state.participants?.length) {
          // Match saved participants with database entries
          participants = state.participants.map(sp => {
            const dbEntry = CITY_DATABASE.find(c => c.tz === sp.tz && c.city === sp.city);
            return {
              ...(dbEntry || sp),
              customStart: sp.customStart,
              customEnd: sp.customEnd,
              sleepStartH: sp.sleepStartH ?? 23,
              sleepStartM: sp.sleepStartM ?? 0,
              sleepEndH: sp.sleepEndH ?? 7,
              sleepEndM: sp.sleepEndM ?? 0,
              availMode: sp.availMode || 'sleep'
            };
          }).filter(p => p.tz);

          meetingUtcMinute = state.meetingUtcMinute || 540;
          meetingDuration = state.meetingDuration || 30;
          recurringType = state.recurringType || 'none';

          const durSelect = $('#meeting-duration');
          if (durSelect) durSelect.value = String(meetingDuration);
          const recurSelect = $('#meeting-recurring');
          if (recurSelect) recurSelect.value = recurringType;
        }
      }
    } catch (e) {}
  }

  function loadFromHash() {
    const hashState = ExportManager.decodePermalink(window.location.hash);
    if (hashState && hashState.cities.length) {
      participants = hashState.cities.map(c => ({ ...c, customStart: undefined, customEnd: undefined }));
      meetingUtcMinute = hashState.utcMinute || 540;
      meetingDuration = hashState.durationMinutes || 30;
      if (hashState.dateStr) {
        meetingDate = new Date(hashState.dateStr + 'T12:00:00');
        const dateInput = $('#meeting-date');
        if (dateInput) dateInput.value = hashState.dateStr;
      }
      renderAll();
    }
  }

  // ---- Toast Notifications ----
  function showToast(message, type = 'info') {
    const container = $('#toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = '0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ---- Public API (Library-style) ----
  // Exposed for advanced users via browser console
  window.ZamanZingo = {
    get_overlap_stats: (cities, date) => {
      const ps = cities.map(c => {
        const found = CITY_DATABASE.find(db => db.city.toLowerCase() === c.toLowerCase() || db.aliases?.some(a => a.toLowerCase() === c.toLowerCase()));
        return found ? { ...found, customStart: undefined, customEnd: undefined } : null;
      }).filter(Boolean);
      return ZingoEngine.getOverlapStats(ps, date || new Date(), 30);
    },
    format_iso_to_all: (isoString, cities) => {
      const ps = cities.map(c => {
        const found = CITY_DATABASE.find(db => db.city.toLowerCase() === c.toLowerCase() || db.aliases?.some(a => a.toLowerCase() === c.toLowerCase()));
        return found || null;
      }).filter(Boolean);
      return ZingoEngine.formatIsoToAll(isoString, ps);
    },
    addCity: (name) => {
      const found = CITY_DATABASE.find(c =>
        c.city.toLowerCase() === name.toLowerCase() ||
        c.aliases?.some(a => a.toLowerCase() === name.toLowerCase())
      );
      if (found) { addParticipant(found); return true; }
      return false;
    }
  };

  // ---- Start ----
  document.addEventListener('DOMContentLoaded', init);

  return { init };
})();
