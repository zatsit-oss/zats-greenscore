# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Project backup: export all projects to a JSON file and import them back, from a file or pasted JSON, with a single overwrite / skip choice for name conflicts (#56)
- Sample project: a "Load a sample project" button on the empty dashboard loads a fictitious project with both evaluations completed (#76)
- App version displayed in the footer, linked to the release notes (#54)
- `/resolve-issue` workflow for AI coding agents (design with human approval, TDD, implementation, quality gate), and an `E2E_PORT` variable to run E2E tests on another port (#75)

### Changed

- Production hosting moved from Google Cloud to Clever Cloud Cellar; Firebase Hosting is kept for pull request previews, the GCP workflow is deprecated and manual only (#58)
- Docker image made usable for self-hosting: relative redirects, gzip for CSS and JS, the same cache policy as production, security headers and Content-Security-Policy
- Agent guidance moved to `AGENTS.md`, README badges added (#74)

### Fixed

- API Green Score: formulas are evaluated without `new Function`, so the score stays correct under a Content-Security-Policy without `'unsafe-eval'` (#78)
- Accessibility: toasts are announced by screen readers through live regions present from page load, and each project card link has a unique accessible name ("View project details: <name>") (#76)

### Documentation

- User guide: the FAQ no longer says export is planned; it documents backup, import and the sample project
- Project management spec rewritten for multi-evaluation projects; README, deployment guide (Docker self-hosting) and agent rules updated

## [1.1.1] - 2026-06-08

### Fixed

- EROOM scoring: corrected the score denominator to match the EOF reference model — partially answered categories were massively over-scored (e.g. 57% instead of 9%). Unanswered questions now count as untapped potential, and not_applicable / to_evaluate / in-progress answers are excluded from the maximum
- API Green Score: aligned badge colour, documentation and spec with the official point-based ranking bands (the grade letter and badge colour could disagree)
- Dashboard: removed the EROOM response counter that showed even for never-started evaluations; the EROOM score now stays hidden ("--") until the evaluation is complete; in-progress score badges are labelled by evaluation type
- Dashboard: a project is marked "Completed" only when all of its evaluations are complete

### Documentation

- Corrected the EROOM data-model scoring metadata to match the verified implementation (Ease of Change mapping, global score over standard categories 1-5)

## [1.1.0] - 2026-05-29

### Added

- EROOM preliminary step support via generic `PreliminaryConfig` on evaluation types (label, thresholds, blocking flag, recommendations)
- Dedicated Quick Diagnosis card on project view, distinct from the advanced score
- `preliminaryScore` persisted on evaluations

### Changed

- Separated EROOM Quick Diagnosis (category 0) from Advanced Diagnosis (categories 1-6)
- Advanced score, interpretation and radar chart now stay hidden until at least one advanced question is answered
- Advanced summary cards explicitly labeled "Advanced Diagnosis"
- CC BY-SA 4.0 attribution added for EROOM data
- README updated with badges and new information

## [1.0.0] - 2026-03-04

### Added

- Multi-evaluation support with dashboard filtering
- EROOM Optimization Framework evaluation type
- EROOM score interpretation context on project view
- Status icons on EROOM questions
- Answers counter on audit questionnaire
- About and documentation pages
- Welcome hero with info when no project exists
- Light theme contrast improvements on quick diagnosis
- Multiple scores display on project card
- Project deletion from dashboard
- Unit tests with Vitest (165 tests)
- E2E tests with Playwright (navigation, theme, projects, audits)

### Changed

- Hexagonal architecture: services layer (audit, dashboard, evaluation, project, theme)
- Score calculation updated to match EROOM 1.1 sheet
- Extracted reusable CSS classes
- Renamed app to Zats Green Score
- Moved Question and Answers interfaces to `src/types/apigreenscore`
- Updated all API Green Score question descriptions
- Translated documentation to English
- Improved question UI for mobile

### Fixed

- XSS vulnerabilities: replaced innerHTML with safe DOM manipulation
- WCAG AA contrast compliance (stepper labels, text fields, footer icons)
- Accessibility improvements across all pages and components
- Theme contrast in light and dark mode
- Dashboard always redirects to project view page
- Score calculation no longer only based on API Green Score
- Type compatibility for EROOM answer values

### Security

- Removed all innerHTML usage in favor of DOM API
- Code review corrections for security and types
