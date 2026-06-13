# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the App

Open `index.html` directly in a browser — no build step, no server required. In PowerShell:

```powershell
Start-Process "index.html"
```

There are no tests, no linter, and no package manager in this project.

## Architecture

Single-page app in 3 files with no external dependencies (except Chart.js 4.4.0 and Google Fonts, both loaded from CDN at runtime):

- **`index.html`** — all markup: sidebar nav, 5 page sections (`#page-dashboard`, `#page-contacts`, `#page-deals`, `#page-activities`, `#page-reports`), and 4 modal overlays.
- **`style.css`** — all styles. No preprocessor.
- **`app.js`** — all logic. No modules, no framework.

Pages are shown/hidden by toggling the `.active` CSS class; the active nav button also gets `.active`.

### Data layer

Three arrays (`contacts`, `deals`, `activities`) are the entire data model. They are loaded from `localStorage` on startup via `load(key, default)` and written back with `save(key, val)` after every mutation. Auto-increment IDs are stored separately (`crm_cid`, `crm_did`, `crm_aid`). All six `localStorage` keys are prefixed with `crm_`.

Default seed data (2 contacts, 3 deals, 0 activities) is loaded on first run when `localStorage` is empty.

### Constants

`STAGE_LABELS` and `ACTIVITY_TYPES` at the top of `app.js` are the single source of truth for deal stages and activity type values. The deal stage `<select>` in the modal and the kanban column rendering both derive from `STAGE_LABELS`.

### Rendering pattern

Each page has a dedicated `render*()` function that rebuilds the target container's `innerHTML` from scratch. Event listeners on dynamic content use **event delegation** — one listener on the container checks `e.target.closest('[data-action]')` and dispatches by `data-action` attribute value.

### Modal pattern

All modals share the same open/close helpers (`openModal(id)` / `closeModal(id)`) which toggle the `.open` class. Clicking the overlay backdrop also closes any modal. The 4 modals are: `modal-contact` (add/edit), `modal-deal` (add/edit), `modal-activity` (add/edit), `modal-contact-detail` (read-only contact detail with related deals and activities).

### Key relationships

- `deals[].contactId` → `contacts[].id` (foreign key, no referential integrity enforcement)
- `activities[].contactId` → `contacts[].id`
- The Raporlar page uses Chart.js; chart instances are stored in module-level variables (`_chartStages`, `_chartTop`) and destroyed before re-render to avoid canvas reuse errors.

### Notable features

- **Kanban drag-and-drop**: Deal cards on the Fırsatlar page are `draggable="true"`. Dropping a card onto a different column updates `deal.stage` and re-renders.
- **CSV export**: Both Müşteriler and Fırsatlar pages export CSV via `exportToCSV()`. Files use semicolons as separators and a UTF-8 BOM so Turkish characters open correctly in Excel.
- **Activity completion**: Activities have a `done` boolean toggled by a checkbox. Completed activities get the `done` CSS class for visual strikethrough.

### XSS protection

All user-supplied strings rendered into `innerHTML` must go through `esc(str)`, which HTML-encodes `& < > "`.
