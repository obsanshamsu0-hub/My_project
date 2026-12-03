# RoadMind Ethiopia — Municipal Infrastructure Intelligence Platform

Full-stack AI road damage detection, geospatial monitoring, maintenance prioritization, and citizen reporting platform built for the **Jimma City Pilot Network**.

## Stack

- **Backend**: Node.js (`v24+`), Express.js, Multer (image uploads), built-in `node:sqlite` (`DatabaseSync`) persistent database
- **Frontend**: Tailwind CSS (RoadMind design tokens), Poppins / Inter / Noto Sans Ethiopic / JetBrains Mono typography, Lucide Icons, Leaflet interactive map (with offline SVG fallback), and **Trilingual UI (`English`, `አማርኛ / Amharic`, `Afaan Oromoo`)**
- **AI Road Defect Analyzer**: Deterministic & image-buffered classification engine (`server/services/aiAnalyzer.js`) producing bounding boxes, severity scores, repair area estimates ($m^2$), ETB cost projections, localized engineering recommendations (`en`/`am`/`om`), and priority scores

## Features

1. **Municipal Infrastructure Dashboard** — Live 6 KPI cards, Road Damage Distribution bars, Severity Distribution donut chart, Affected Neighborhoods (`Hermata Merkato`, `Bosa Addis Ketema`, `Mendera Kochi`, `Jiren Kebele`, `Ginjo Guduru`), Highest-Priority corridors, and searchable recent reports.
2. **AI Detection Studio (`#ai-detection`)** — Upload road photos or test instant sample Jimma road captures with live bounding box overlays and one-click publishing to SQLite.
3. **Damage Reports Registry (`#reports`)** — Search, filter by severity/status/kebele, inspect full audit timelines in a slide-over drawer, and export CSV/JSON.
4. **Interactive Road Damage Map (`#map`)** — Plot all Jimma defects on Leaflet / SVG GIS with severity filtering and kebele zoom.
5. **Severity Assessment (`#severity`)** — Calibrate municipal severity cutoffs & drainage multipliers and recalculate all network scores live.
6. **Maintenance Prioritization & Dispatch (`#priority`)** — Ranked repair queue, work order dispatch modal (`POST /api/work-orders`), and crew completion workflow.
7. **Inspectors & Verification (`#inspectors`)** — Engineering team workload directory and pending verification sign-off queue.
8. **Analytics & Budget Intelligence (`#analytics`)** — Unrepaired backlog cost (ETB), damaged area ($m^2$), weekly detection vs. repair trends, and kebele cost matrix.
9. **Citizen Mobile UI (`#citizen`)** — Interactive citizen reporting phone simulator with real-time AI triage and Tracking ID lookup.

## Getting Started

```bash
cd roadmind-ethiopia
npm install
npm start
```

Open `http://localhost:3001` in your browser.

## Running Tests

```bash
npm test
```
