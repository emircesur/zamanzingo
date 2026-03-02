/* ============================================================
   ZamanZingo — Core Overlap Engine
   Poly-overlap, Misery Index, Golden Window, DST Detection,
   Gap Finder, Rotational Equity, and utility functions
   ============================================================ */

const ZingoEngine = (() => {
  const { DateTime, Duration, Interval, Info } = luxon;

  // ---- Constants ----
  const DEFAULT_WORK_START = 9;  // 9 AM
  const DEFAULT_WORK_END = 17;   // 5 PM
  const SHOULDER_BEFORE = 7;     // 7 AM
  const SHOULDER_AFTER = 19;     // 7 PM
  const DEFAULT_SLEEP_START = 23; // 11 PM
  const DEFAULT_SLEEP_END = 7;    // 7 AM

  // Misery weights by hour (0-23). Higher = worse for meetings.
  // 0 = midnight, peaks around 2-4 AM
  const MISERY_WEIGHTS = [
    80, 90, 95, 100, 95, 85, 60, 30,  // 0-7
    10, 0, 0, 0, 0, 0, 0, 0,          // 8-15 (work hours = 0 misery)
    0, 5, 15, 30, 45, 55, 65, 75       // 16-23
  ];

  /**
   * Check if a given hour:minute falls within a sleep window.
   * Supports overnight sleep (e.g., 23:00 - 07:00).
   * @param {number} hour - Local hour (0-23)
   * @param {number} minute - Local minute (0-59)
   * @param {number} sleepStartH - Sleep start hour
   * @param {number} sleepStartM - Sleep start minute
   * @param {number} sleepEndH - Sleep end hour
   * @param {number} sleepEndM - Sleep end minute
   * @returns {boolean}
   */
  function isInSleepWindow(hour, minute, sleepStartH, sleepStartM, sleepEndH, sleepEndM) {
    const timeInMinutes = hour * 60 + minute;
    const sleepStart = sleepStartH * 60 + sleepStartM;
    const sleepEnd = sleepEndH * 60 + sleepEndM;

    if (sleepStart <= sleepEnd) {
      // Same-day sleep (e.g., 13:00-15:00 nap)
      return timeInMinutes >= sleepStart && timeInMinutes < sleepEnd;
    } else {
      // Overnight sleep (e.g., 23:00-07:00)
      return timeInMinutes >= sleepStart || timeInMinutes < sleepEnd;
    }
  }

  /**
   * Get the hour classification for a given local hour
   * Uses the new sleep-based "open availability" model:
   *   - If custom sleep hours are set, use them
   *   - If custom work hours are set (legacy), use them
   *   - Otherwise use defaults
   * Returns: 'work' (available), 'shoulder' (marginal), 'sleep' (unavailable)
   */
  function classifyHour(localHour, customStart, customEnd, sleepConfig) {
    // New sleep-based model
    if (sleepConfig) {
      const { sleepStartH, sleepStartM, sleepEndH, sleepEndM } = sleepConfig;
      if (isInSleepWindow(localHour, 0, sleepStartH, sleepStartM || 0, sleepEndH, sleepEndM || 0)) {
        return 'sleep';
      }
      // Shoulder = within 1 hour of sleep boundaries
      const wakeHour = sleepEndH + (sleepEndM > 0 ? 1 : 0);
      const bedHour = sleepStartH;
      if (localHour === (wakeHour % 24) || localHour === ((bedHour - 1 + 24) % 24)) {
        return 'shoulder';
      }
      return 'work';
    }

    // Legacy work-hours model
    const ws = customStart ?? DEFAULT_WORK_START;
    const we = customEnd ?? DEFAULT_WORK_END;
    const sb = Math.max(0, ws - 2);
    const sa = Math.min(23, we + 2);

    if (localHour >= ws && localHour < we) return 'work';
    if ((localHour >= sb && localHour < ws) || (localHour >= we && localHour < sa)) return 'shoulder';
    return 'sleep';
  }

  /**
   * Classify an hour with minute-level precision
   */
  function classifyHourMinute(localHour, localMinute, customStart, customEnd, sleepConfig) {
    if (sleepConfig) {
      const { sleepStartH, sleepStartM, sleepEndH, sleepEndM } = sleepConfig;
      if (isInSleepWindow(localHour, localMinute, sleepStartH, sleepStartM || 0, sleepEndH, sleepEndM || 0)) {
        return 'sleep';
      }
      // Shoulder = within 60 minutes of sleep boundaries
      const sleepStartMin = sleepStartH * 60 + (sleepStartM || 0);
      const sleepEndMin = sleepEndH * 60 + (sleepEndM || 0);
      const timeMin = localHour * 60 + localMinute;

      const distToSleepStart = (sleepStartMin - timeMin + 1440) % 1440;
      const distFromSleepEnd = (timeMin - sleepEndMin + 1440) % 1440;

      if (distToSleepStart <= 60 || distFromSleepEnd <= 60) {
        return 'shoulder';
      }
      return 'work';
    }

    // Fallback to hour-based
    return classifyHour(localHour, customStart, customEnd);
  }

  /**
   * Get the misery score for a local hour (0 best, 100 worst)
   * Custom hours shift the curve; sleep config uses sleep window
   */
  function getMiseryForHour(localHour, customStart, customEnd, sleepConfig) {
    if (sleepConfig) {
      const cls = classifyHour(localHour, undefined, undefined, sleepConfig);
      if (cls === 'sleep') return 100;
      if (cls === 'shoulder') return 40;
      return 0;
    }

    const ws = customStart ?? DEFAULT_WORK_START;
    const we = customEnd ?? DEFAULT_WORK_END;

    // Shift from default 9-17 reference
    const shift = ws - DEFAULT_WORK_START;
    const adjustedHour = ((localHour - shift) % 24 + 24) % 24;
    return MISERY_WEIGHTS[adjustedHour];
  }

  /**
   * Get the sleep config from a participant (helper)
   */
  function getSleepConfig(p) {
    if (p.sleepStartH !== undefined && p.sleepEndH !== undefined) {
      return {
        sleepStartH: p.sleepStartH,
        sleepStartM: p.sleepStartM || 0,
        sleepEndH: p.sleepEndH,
        sleepEndM: p.sleepEndM || 0
      };
    }
    return null;
  }

  /**
   * Calculate the "Health Score" (inverse of misery) for a meeting at a given UTC hour
   * across all participants. Returns 0-100 (100 = perfect health)
   *
   * @param {number} utcHour - Hour in UTC (0-23, can be fractional)
   * @param {Array} participants - [{ tz, customStart, customEnd }]
   * @param {Date} date - The date for DST awareness
   * @returns {number} Health score 0-100
   */
  function calculateHealthScore(utcHour, participants, date) {
    if (!participants.length) return 0;

    let totalMisery = 0;
    for (const p of participants) {
      // Build a UTC datetime, then convert to participant's zone
      const baseDate = date ? DateTime.fromJSDate(date).toUTC() : DateTime.utc();
      const actualDt = baseDate
        .set({ hour: Math.floor(utcHour), minute: Math.round((utcHour % 1) * 60), second: 0, millisecond: 0 })
        .setZone(p.tz);

      const localHour = actualDt.hour + actualDt.minute / 60;
      const sc = getSleepConfig(p);
      totalMisery += getMiseryForHour(Math.floor(localHour), p.customStart, p.customEnd, sc);
    }

    const avgMisery = totalMisery / participants.length;
    return Math.max(0, Math.round(100 - avgMisery));
  }

  /**
   * Get overlap statistics for a set of participants on a given date
   * Returns the "Golden Window" — the best contiguous meeting slot
   *
   * @param {Array} participants - [{ tz, customStart, customEnd, city, country }]
   * @param {Date} date
   * @param {number} durationMinutes
   * @returns {{ bestStart, bestEnd, bestScore, allSlots: [{utcHour, score, localTimes}] }}
   */
  function getOverlapStats(participants, date, durationMinutes = 30) {
    if (!participants.length) return { bestStart: null, bestEnd: null, bestScore: 0, allSlots: [] };

    const slots = [];
    const durationHours = durationMinutes / 60;

    // Check every 15-minute increment
    for (let utcMinute = 0; utcMinute < 24 * 60; utcMinute += 15) {
      const utcHour = utcMinute / 60;

      // Calculate average health for the duration block
      let blockScore = 0;
      const steps = Math.max(1, Math.floor(durationMinutes / 15));
      for (let s = 0; s < steps; s++) {
        const checkHour = (utcHour + (s * 15) / 60) % 24;
        blockScore += calculateHealthScore(checkHour, participants, date);
      }
      blockScore = Math.round(blockScore / steps);

      // Get local times for each participant
      const localTimes = participants.map(p => {
        const dt = DateTime.fromJSDate(date || new Date())
          .toUTC()
          .set({ hour: Math.floor(utcHour), minute: Math.round((utcHour % 1) * 60), second: 0, millisecond: 0 })
          .setZone(p.tz);
        return {
          city: p.city,
          flag: p.flag,
          tz: p.tz,
          time: dt.toFormat('HH:mm'),
          hour: dt.hour,
          minute: dt.minute,
          classification: classifyHour(dt.hour, p.customStart, p.customEnd, getSleepConfig(p)),
          abbreviation: dt.toFormat('ZZZZ'),
          offset: dt.toFormat('ZZ')
        };
      });

      slots.push({ utcHour, utcMinute, score: blockScore, localTimes });
    }

    // Find the best slot
    let best = slots[0];
    for (const slot of slots) {
      if (slot.score > best.score) best = slot;
    }

    return {
      bestStart: best.utcHour,
      bestEnd: (best.utcHour + durationHours) % 24,
      bestScore: best.score,
      bestSlot: best,
      allSlots: slots
    };
  }

  /**
   * "Golden Window" Algorithm - Find the top N best meeting times
   * Sorted by health score descending
   */
  function suggestBestTimes(participants, date, durationMinutes = 30, topN = 5) {
    const stats = getOverlapStats(participants, date, durationMinutes);
    const sorted = [...stats.allSlots].sort((a, b) => b.score - a.score);

    // De-duplicate close times (within 30 min)
    const results = [];
    for (const slot of sorted) {
      if (results.length >= topN) break;
      const tooClose = results.some(r => Math.abs(r.utcMinute - slot.utcMinute) < 30 ||
        Math.abs(r.utcMinute - slot.utcMinute) > 23 * 60 + 30);
      if (!tooClose) results.push(slot);
    }

    return results;
  }

  /**
   * "Find the Gap" — Scan the next N days for the best meeting window
   * @param {Array} participants
   * @param {Date} startDate
   * @param {number} days
   * @param {number} durationMinutes
   * @returns {Array<{ date, slot }>}
   */
  function findTheGap(participants, startDate, days = 7, durationMinutes = 30) {
    const results = [];
    for (let d = 0; d < days; d++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + d);
      const dayStats = getOverlapStats(participants, date, durationMinutes);
      if (dayStats.bestSlot) {
        results.push({
          date: new Date(date),
          dateStr: DateTime.fromJSDate(date).toFormat('ccc, LLL dd yyyy'),
          slot: dayStats.bestSlot,
          score: dayStats.bestScore
        });
      }
    }
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  /**
   * DST Change Detection
   * Check if any participant's offset changes between two dates
   * @param {Array} participants
   * @param {Date} date1
   * @param {Date} date2
   * @returns {Array<{ city, tz, oldOffset, newOffset, changeDate }>}
   */
  function detectDSTChanges(participants, date1, date2) {
    const changes = [];

    for (const p of participants) {
      const dt1 = DateTime.fromJSDate(date1).setZone(p.tz);
      const dt2 = DateTime.fromJSDate(date2).setZone(p.tz);

      if (dt1.offset !== dt2.offset) {
        // Find the exact change date
        let low = DateTime.fromJSDate(date1);
        let high = DateTime.fromJSDate(date2);
        while (high.diff(low, 'hours').hours > 12) {
          const mid = low.plus({ milliseconds: high.diff(low).milliseconds / 2 });
          if (mid.setZone(p.tz).offset === dt1.offset) {
            low = mid;
          } else {
            high = mid;
          }
        }

        changes.push({
          city: p.city,
          flag: p.flag,
          tz: p.tz,
          oldOffset: dt1.toFormat('ZZ'),
          newOffset: dt2.toFormat('ZZ'),
          changeDate: high.toFormat('ccc, LLL dd yyyy'),
          direction: dt2.offset > dt1.offset ? 'Spring Forward' : 'Fall Back'
        });
      }
    }

    return changes;
  }

  /**
   * Detect "DST Cliff" — periods where some countries have shifted but others haven't
   * @param {Array} participants
   * @param {Date} date - check around this date (+/- 4 weeks)
   * @returns {Array}
   */
  function detectDSTCliff(participants, date) {
    const warnings = [];
    const baseDate = DateTime.fromJSDate(date);

    // Check weekly for 8 weeks
    for (let week = -2; week <= 6; week++) {
      const checkDate = baseDate.plus({ weeks: week });
      const nextWeek = checkDate.plus({ weeks: 1 });

      const shifters = [];
      const stable = [];

      for (const p of participants) {
        const dt1 = checkDate.setZone(p.tz);
        const dt2 = nextWeek.setZone(p.tz);
        if (dt1.offset !== dt2.offset) {
          shifters.push({
            city: p.city,
            flag: p.flag,
            from: dt1.toFormat('ZZ'),
            to: dt2.toFormat('ZZ'),
            direction: dt2.offset > dt1.offset ? 'Springs Forward' : 'Falls Back'
          });
        } else {
          stable.push({ city: p.city, flag: p.flag });
        }
      }

      if (shifters.length > 0 && stable.length > 0) {
        warnings.push({
          weekOf: checkDate.toFormat('LLL dd'),
          shifters,
          stable,
          message: `${shifters.map(s => s.flag + ' ' + s.city).join(', ')} ${shifters[0].direction} this week, but ${stable.map(s => s.flag + ' ' + s.city).join(', ')} stays the same. Meeting time shifts by ~1 hour.`
        });
      }
    }

    return warnings;
  }

  /**
   * Buffer Time Warning — flag if meeting is near a participant's log-off time
   */
  function checkBufferWarnings(utcHour, durationMinutes, participants, date) {
    const warnings = [];
    const durationHours = durationMinutes / 60;

    for (const p of participants) {
      const dt = DateTime.fromJSDate(date || new Date())
        .toUTC()
        .set({ hour: Math.floor(utcHour), minute: Math.round((utcHour % 1) * 60) })
        .setZone(p.tz);

      const meetingEnd = dt.plus({ minutes: durationMinutes });
      const sc = getSleepConfig(p);
      
      if (sc) {
        // Sleep-based: warn if meeting approaches sleep time
        const sleepStartMin = sc.sleepStartH * 60 + sc.sleepStartM;
        const meetEndMin = meetingEnd.hour * 60 + meetingEnd.minute;
        const dist = (sleepStartMin - meetEndMin + 1440) % 1440;
        if (dist <= 30 && dist > 0) {
          warnings.push({
            city: p.city,
            flag: p.flag,
            message: `Meeting ends at ${meetingEnd.toFormat('HH:mm')} for ${p.city} — just ${dist} min before their sleep time (${String(sc.sleepStartH).padStart(2,'0')}:${String(sc.sleepStartM).padStart(2,'0')})`
          });
        }
      } else {
        const workEnd = p.customEnd || DEFAULT_WORK_END;
        if (meetingEnd.hour >= workEnd - 0.25 && meetingEnd.hour <= workEnd + 0.5 && meetingEnd.hour > dt.hour) {
          warnings.push({
            city: p.city,
            flag: p.flag,
            message: `Meeting ends at ${meetingEnd.toFormat('HH:mm')} for ${p.city} — right at their log-off time (${workEnd}:00)`
          });
        }
      }
    }

    return warnings;
  }

  /**
   * Rotational Equity Suggestion
   * For recurring meetings, suggest alternating "late" duties
   */
  function getRotationalEquity(participants, utcHour, date) {
    if (participants.length < 2) return null;

    // Calculate who has the worst time
    const ranked = participants.map(p => {
      const dt = DateTime.fromJSDate(date || new Date())
        .toUTC()
        .set({ hour: Math.floor(utcHour), minute: Math.round((utcHour % 1) * 60) })
        .setZone(p.tz);
      const misery = getMiseryForHour(dt.hour, p.customStart, p.customEnd, getSleepConfig(p));
      return { ...p, misery, localHour: dt.hour, localTime: dt.toFormat('HH:mm') };
    }).sort((a, b) => b.misery - a.misery);

    const worst = ranked[0];
    const best = ranked[ranked.length - 1];

    if (worst.misery < 20) return null; // Everyone's fine

    // Find a time that flips — makes it late for the "best" person instead
    const suggested = suggestBestTimes(
      participants.map(p => p.city === worst.city ? { ...p, customStart: 9, customEnd: 17 } : p),
      date, 30, 3
    );

    return {
      currentWorst: worst,
      currentBest: best,
      ranked,
      suggestion: `Last time was late for ${worst.flag} ${worst.city} (${worst.localTime}). Consider rotating — next time, pick a slot that's late for ${best.flag} ${best.city} instead.`,
      alternativeSlots: suggested
    };
  }

  /**
   * Format a single ISO timestamp to all participant local times
   * @param {string} isoString
   * @param {Array} participants
   * @returns {Array<{ city, flag, time, offset, abbreviation }>}
   */
  function formatIsoToAll(isoString, participants) {
    const dt = DateTime.fromISO(isoString);
    return participants.map(p => {
      const local = dt.setZone(p.tz);
      return {
        city: p.city,
        flag: p.flag,
        time: local.toFormat('HH:mm'),
        fullTime: local.toFormat('cccc, LLL dd yyyy HH:mm'),
        offset: local.toFormat('ZZ'),
        abbreviation: local.toFormat('ZZZZ')
      };
    });
  }

  /**
   * Get the 24-hour classification array for a timezone on a given date
   * @param {string} tz
   * @param {Date} date
   * @param {number} customStart
   * @param {number} customEnd
   * @returns {Array<{ hour, classification, localHour }>}
   */
  function get24HourProfile(tz, date, customStart, customEnd, sleepConfig) {
    const profile = [];
    for (let utcHour = 0; utcHour < 24; utcHour++) {
      const dt = DateTime.fromJSDate(date || new Date())
        .toUTC()
        .set({ hour: utcHour, minute: 0, second: 0, millisecond: 0 })
        .setZone(tz);
      const localHour = dt.hour;
      profile.push({
        utcHour,
        localHour,
        localTime: dt.toFormat('HH:mm'),
        classification: classifyHour(localHour, customStart, customEnd, sleepConfig)
      });
    }
    return profile;
  }

  /**
   * Calculate the total overlap of "work hours" across all participants
   */
  function getWorkOverlapHours(participants, date) {
    const hours = [];
    for (let utcH = 0; utcH < 24; utcH++) {
      const allWorking = participants.every(p => {
        const dt = DateTime.fromJSDate(date || new Date())
          .toUTC()
          .set({ hour: utcH, minute: 0 })
          .setZone(p.tz);
        return classifyHour(dt.hour, p.customStart, p.customEnd, getSleepConfig(p)) === 'work';
      });
      if (allWorking) hours.push(utcH);
    }
    return hours;
  }

  /**
   * Get the number of work-overlap hours
   */
  function getWorkOverlapCount(participants, date) {
    return getWorkOverlapHours(participants, date).length;
  }

  return {
    classifyHour,
    classifyHourMinute,
    getMiseryForHour,
    getSleepConfig,
    isInSleepWindow,
    calculateHealthScore,
    getOverlapStats,
    suggestBestTimes,
    findTheGap,
    detectDSTChanges,
    detectDSTCliff,
    checkBufferWarnings,
    getRotationalEquity,
    formatIsoToAll,
    get24HourProfile,
    getWorkOverlapHours,
    getWorkOverlapCount,
    DEFAULT_WORK_START,
    DEFAULT_WORK_END,
    DEFAULT_SLEEP_START,
    DEFAULT_SLEEP_END
  };
})();
