# ZamanZingo

**Intelligent global meeting time zone overlap calculator.**

Schedule meetings across time zones with confidence. ZamanZingo calculates the best meeting windows, shows who's sleeping, flags DST shifts, and makes global collaboration painless.

## [Live Demo →](https://emircesur.github.io/zamanzingo/)

---

## Features

- **Heatmap Scheduler** — 24-hour availability ribbons for every participant, color-coded by availability
- **Sleep-Based Availability** — Set when people sleep; everything else is open. Minute-level precision with presets (Standard, Early Bird, Night Owl, Late Riser)
- **Golden Window Algorithm** — Finds the optimal meeting time that minimizes everyone's misery
- **Misery Index** — Quantifies how painful a time slot is for each participant (0–100)
- **Meeting Health Score** — Single 0–100 score for any proposed time, with per-person breakdown
- **DST Detection** — Warns about upcoming Daylight Saving Time shifts and "DST cliffs" where some regions shift but others don't
- **Holiday Warnings** — Flags public holidays via [Nager.Date API](https://date.nager.at/)
- **Find the Gap** — Scans the next 7 days to find the absolute best meeting window
- **Rotational Equity** — Suggests rotating "late night" duty so no one always suffers
- **World Map Visualizer** — Canvas day/night terminator showing who's in darkness
- **Export Everywhere** — `.ics` download, Google Calendar link, Slack/Teams clipboard format, human-readable summary
- **Permalinks** — Share your exact setup via URL hash
- **Quick Add** — One-click buttons for popular cities (NYC, London, Tokyo, Sydney, etc.)
- **Keyboard Shortcuts** — `/` search, `S` suggest, `G` gap finder, `T` theme, `?` help
- **Dark / Light Theme** — Auto-detects system preference, togglable
- **PWA** — Works offline with Service Worker caching
- **90+ Cities** — Searchable database with IANA timezone support and aliases

## Tech Stack

- **Vanilla JS** — No frameworks, no build step
- **Luxon** — IANA timezone handling via CDN
- **Canvas API** — Day/night world map
- **CSS Custom Properties** — Full theme system
- **Service Worker** — Offline-first PWA
- **Google Fonts** — Space Grotesk (logo), Inter (UI), JetBrains Mono (times)

## Getting Started

Just open `index.html` in a browser, or serve it:

```bash
python -m http.server 8765
```

Then visit `http://localhost:8765`.

## Deployment

Pushes to `main` automatically deploy to GitHub Pages via the included GitHub Actions workflow.

## License

MIT

---

Built by [@emircesur](https://github.com/emircesur)
