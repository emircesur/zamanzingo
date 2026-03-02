/* ============================================================
   ZamanZingo — Heatmap Renderer
   Interactive 24-hour ribbons with meeting block overlay
   ============================================================ */

const HeatmapRenderer = (() => {
  const { DateTime } = luxon;

  let meetingStartMinute = 9 * 60; // Default: 9 AM UTC
  let meetingDurationMinutes = 30;
  let isDragging = false;

  /**
   * Render the full heatmap for all participants
   */
  function render(participants, date) {
    const container = document.getElementById('heatmap-container');
    if (!container) return;
    container.innerHTML = '';

    if (!participants.length) {
      container.innerHTML = '<p style="color:var(--text-3);font-size:0.875rem;padding:20px;text-align:center;">Add participants above to see the availability heatmap</p>';
      return;
    }

    // Render each participant's ribbon
    participants.forEach((p, idx) => {
      const row = document.createElement('div');
      row.className = 'heatmap-row';

      // Label
      const label = document.createElement('div');
      label.className = 'heatmap-label';
      label.innerHTML = `<span class="flag">${p.flag}</span><span>${p.city}</span>`;
      row.appendChild(label);

      // Ribbon
      const ribbon = document.createElement('div');
      ribbon.className = 'heatmap-ribbon';
      ribbon.dataset.participantIdx = idx;

      const profile = ZingoEngine.get24HourProfile(p.tz, date, p.customStart, p.customEnd, ZingoEngine.getSleepConfig(p));

      for (let utcH = 0; utcH < 24; utcH++) {
        const cell = document.createElement('div');
        cell.className = `heatmap-cell ${profile[utcH].classification}`;
        cell.dataset.utcHour = utcH;

        // Check if this cell is within the meeting window
        const cellStartMin = utcH * 60;
        const cellEndMin = cellStartMin + 60;
        const meetEnd = meetingStartMinute + meetingDurationMinutes;
        if (meetEnd <= 24 * 60) {
          if (cellStartMin < meetEnd && cellEndMin > meetingStartMinute) {
            cell.classList.add('meeting-window');
          }
        } else {
          // Wraps around midnight
          if (cellStartMin < (meetEnd % (24 * 60)) || cellEndMin > meetingStartMinute) {
            cell.classList.add('meeting-window');
          }
        }

        const hourLabel = document.createElement('span');
        hourLabel.className = 'cell-hour';
        hourLabel.textContent = profile[utcH].localTime;
        cell.appendChild(hourLabel);

        // Tooltip
        cell.title = `${p.city}: ${profile[utcH].localTime} local (UTC ${String(utcH).padStart(2, '0')}:00)`;

        ribbon.appendChild(cell);
      }

      row.appendChild(ribbon);
      container.appendChild(row);
    });

    // Add hour labels row
    const labelsRow = document.createElement('div');
    labelsRow.className = 'heatmap-hour-labels';
    for (let h = 0; h < 24; h++) {
      const lbl = document.createElement('span');
      lbl.className = 'heatmap-hour-label';
      lbl.textContent = String(h).padStart(2, '0');
      labelsRow.appendChild(lbl);
    }
    container.appendChild(labelsRow);
  }

  /**
   * Update the meeting window highlight on existing ribbons
   */
  function updateMeetingWindow(participants, date) {
    const container = document.getElementById('heatmap-container');
    if (!container) return;

    const cells = container.querySelectorAll('.heatmap-cell');
    const meetEnd = meetingStartMinute + meetingDurationMinutes;

    cells.forEach(cell => {
      cell.classList.remove('meeting-window');
      const utcH = parseInt(cell.dataset.utcHour);
      const cellStartMin = utcH * 60;
      const cellEndMin = cellStartMin + 60;

      if (meetEnd <= 24 * 60) {
        if (cellStartMin < meetEnd && cellEndMin > meetingStartMinute) {
          cell.classList.add('meeting-window');
        }
      } else {
        if (cellStartMin < (meetEnd % (24 * 60)) || cellEndMin > meetingStartMinute) {
          cell.classList.add('meeting-window');
        }
      }
    });
  }

  /**
   * Initialize the time slider
   */
  function initSlider(participants, date, onChange) {
    const track = document.getElementById('time-slider-track');
    const thumb = document.getElementById('time-slider-thumb');
    const labelsContainer = document.getElementById('time-slider-labels');
    if (!track || !thumb) return;

    // Render hour marks
    labelsContainer.innerHTML = '';
    for (let h = 0; h < 24; h++) {
      const mark = document.createElement('span');
      mark.className = 'slider-hour-mark';
      mark.textContent = h % 3 === 0 ? String(h).padStart(2, '0') : '';
      labelsContainer.appendChild(mark);
    }

    function updateThumb() {
      const trackWidth = track.offsetWidth;
      const startFrac = meetingStartMinute / (24 * 60);
      const durationFrac = meetingDurationMinutes / (24 * 60);
      thumb.style.left = (startFrac * trackWidth) + 'px';
      thumb.style.width = (durationFrac * trackWidth) + 'px';
    }

    function handlePointer(e) {
      const rect = track.getBoundingClientRect();
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const frac = x / rect.width;
      meetingStartMinute = Math.round(frac * 24 * 60 / 15) * 15; // Snap to 15 min
      meetingStartMinute = Math.max(0, Math.min(meetingStartMinute, 24 * 60 - meetingDurationMinutes));
      updateThumb();
      updateMeetingWindow(participants, date);
      if (onChange) onChange(meetingStartMinute, meetingDurationMinutes);
    }

    track.onpointerdown = (e) => {
      isDragging = true;
      track.setPointerCapture(e.pointerId);
      handlePointer(e);
    };
    track.onpointermove = (e) => { if (isDragging) handlePointer(e); };
    track.onpointerup = () => { isDragging = false; };

    updateThumb();
    // Initial position
    setTimeout(updateThumb, 50);
  }

  function setMeetingStart(minutes) {
    meetingStartMinute = minutes;
  }

  function setMeetingDuration(minutes) {
    meetingDurationMinutes = minutes;
  }

  function getMeetingStart() { return meetingStartMinute; }
  function getMeetingDuration() { return meetingDurationMinutes; }

  return {
    render,
    updateMeetingWindow,
    initSlider,
    setMeetingStart,
    setMeetingDuration,
    getMeetingStart,
    getMeetingDuration
  };
})();
