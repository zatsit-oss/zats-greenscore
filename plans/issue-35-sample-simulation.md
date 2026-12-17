# Plan: Issue #35, sample simulation

Issue: https://github.com/zatsit-oss/zats-greenscore/issues/35

## 1. Context

A first-time visitor of the public site lands on an empty dashboard (welcome hero) and sees no example of what Green Score produces. The issue asks for "a completed simulation with a realistic grade" so the demo website shows at least one result. In the app, a "simulation" is a **project** holding one or more **completed evaluations** (glossary: Project, Audit); the word "simulation" does not exist in the code or UI, so the plan uses "sample project".

## 2. Scope

In:
- One static sample project with **both** frameworks completed: API Green Score (grade B) and EROOM (grade C, quick diagnosis filled), so every dashboard filter and both project views have something to show.
- An explicit "Load a sample project" button on the welcome hero (empty dashboard). One click adds the sample to LocalStorage through the existing import path, then the dashboard shows it.
- The sample is an ordinary project: the user can open, edit, re-audit, export and delete it with the existing UI. Deleting it brings the welcome hero (and the button) back.

Out:
- Automatic seeding on first visit (rejected, see Open questions Q1).
- A read-only demo page outside LocalStorage (rejected, see Q1).
- A "sample" badge or special flag on the project; no change to the `Project` type.
- A sample button on the non-empty dashboard (see Q3).
- Any storage format change: `CURRENT_STORAGE_VERSION` stays at 2, no migration.

## 3. Design

Flow: `WelcomeHero` button -> `index.astro` script -> `project-transfer-service.loadSampleProject()` -> `applyImport()` -> `project-service.restoreProject()` -> `utils/storage`. Hexagonal layering is respected; the page never touches storage.

### 3.1 `src/data/sample-project.ts` (new)

Exports `SAMPLE_PROJECT: Project`. A typed TS module (not JSON) so the compiler checks the `EvaluationType` / `EvaluationStatus` / `ProjectRanking` enums and the shape; a JSON import would need an `as unknown as Project` cast.

- `id`: fixed string `'sample-project'`; `name`: `'Sample project: Weather API'` (any fictional name; must stay stable, it is the dedup key); `description`: one line saying it is a demo with fictional answers and can be deleted.
- `createdAt` / `updatedAt` / `startedAt` / `completedAt`: fixed ISO dates (deterministic tests; no clock dependency).
- No `appVersion` in the fixture; the service stamps `APP_VERSION` at load time.
- `evaluations.apigreenscore` (key order: API Green Score first, so the "All evaluations" card shows it): `status: completed`, all 23 answers set, `score` and `ranking` precomputed. Target: ranking **B** (3000 <= points < 6000), score around 60. Suggested answer set (to be checked by the unit test, not trusted): AR01-AR04 `true`; DE01, DE02, DE04, DE05, DE07, DE08, DE10 `true`; DE03, DE06, DE09, DE11 `false`; US01, US02, US04 `true`; US03, US05 `false`; US06 `2` (consumers); US07 `30` (error rate); LO01 `false`. By hand this gives about 3796 points, score 63, ranking B.
- `evaluations.eroom`: `status: completed`, every question of categories 0-6 answered (no `to_evaluate` / `evaluation_in_progress`, so `validateEroomCompletion` says complete), `score`, `ranking`, `preliminaryScore`, `answeredQuestions`, `totalQuestions` precomputed. Target: ranking **C** (40 < score <= 60), a mix of `strength_confirmed`, `improvement_potential` and a few `not_applicable` in categories 1-5, mixed effort values in category 6, quick diagnosis values 1-5 giving a "medium" preliminary recommendation (25 < preliminaryScore <= 50).

The stored scores are what the view page and dashboard display (`project-view-service` reads `evaluation.score`), so they must equal the values the scoring utils compute from the answers; a unit test guards this (section 5), so a future formula change fails CI instead of showing a stale grade.

Why precomputed rather than computed at runtime: computing needs `apigreenscore-survey-questions.json` (17 KB) and `eroom-data-model-1-1.json` (57 KB) in the dashboard bundle, which today imports neither.

### 3.2 `src/services/project-transfer-service.ts` (change)

Add one function, reusing the import merge (dedup by name, id collision handling, verbatim restore):

```ts
export async function loadSampleProject(): Promise<ImportSummary> {
    // Lazy chunk: sample data is only downloaded when the user asks for it.
    const {SAMPLE_PROJECT} = await import('../data/sample-project');
    return applyImport([{...SAMPLE_PROJECT, appVersion: APP_VERSION}], false);
}
```

Second click (or sample already present by name): `applyImport` returns `skipped: 1`, nothing is overwritten. User data is never touched because `overwrite` is `false`.

### 3.3 `src/components/WelcomeHero.astro` (change)

Add a third CTA next to "+ Create your first project" and "Import projects": `<button id="sampleBtnHero" type="button" class="btn btn-secondary text-base px-6 py-3">Load a sample project</button>`. Same classes as the import button: same touch target, theme and focus styles. Plus one short `text-sm text-muted` line under the CTAs: "Not sure where to start? Load a sample project with fictional answers to see a completed evaluation." (Optional, see Q4.)

### 3.4 `src/pages/index.astro` (change, script only)

Wire `sampleBtnHero`: on click, `await loadSampleProject()`, then `loadWithFilter()` (the hero hides and the card appears via `loadProjects`) and a toast: `added` -> "Sample project loaded.", `skipped` -> "The sample project is already loaded." (info). Wrap in try/catch: on dynamic-import failure, toast "Failed to load the sample project." (error). Reuse the existing `showToast`; no new modal.

### 3.5 `docs/specs/features/projects.md` (change)

Add a short "Sample project" section: what it contains, how it is loaded, that it is a normal deletable project and is skipped if a project with the same name exists.

### Data model / storage impact

None. The sample is a regular `Project` written with `restoreProject`. No new storage key, no `CURRENT_STORAGE_VERSION` change, no migration. Export/import already handle it.

## 4. Acceptance criteria

1. With an empty storage, the welcome hero shows a "Load a sample project" button, reachable by keyboard.
2. Clicking it adds exactly one project named as `SAMPLE_PROJECT.name`; the welcome hero hides and the dashboard shows its card, with a success toast.
3. The sample project has a completed API Green Score evaluation ranked B and a completed EROOM evaluation ranked C with a non-null `preliminaryScore`.
4. The stored score, ranking (and for EROOM `preliminaryScore`, `answeredQuestions`, `totalQuestions`) equal what the scoring utils compute from the stored answers against the current question data.
5. Loading the sample when a project with the same name already exists adds nothing, overwrites nothing, and shows an info toast.
6. Loading the sample never modifies or removes other existing projects.
7. The loaded sample is stamped with the current `APP_VERSION`.
8. The project view of the sample displays both evaluations with their scores (API Green Score score and section chart; EROOM quick diagnosis card, advanced score and radar).
9. Deleting the sample project brings back the welcome hero with the button, and the sample can be loaded again.
10. The sample data is not in the initial dashboard JS: it is loaded only on click (separate chunk).

## 5. Test plan

| # | Level | File | Asserts |
|---|-------|------|---------|
| 3, 4 | Unit | `tests/unit/data/sample-project.test.ts` (new) | Recompute from `SAMPLE_PROJECT` answers: `calculateProjectScore` / `getRankingScore` with the APIGS questions JSON equal stored `score` / `ranking` and ranking is `B`; `calculateEroomGlobalScore`, `getEroomRanking`, `calculateQuickDiagnosisScore` (category with `includeInScore: false`), `validateEroomCompletion` (scored categories) with the EROOM JSON equal stored `score`, `ranking` (= `C`), `preliminaryScore`, `answeredQuestions`, `totalQuestions`, and `isComplete` is true; both statuses are `completed`. Every question id of both frameworks has an answer. |
| 2, 6, 7 | Unit | `tests/unit/services/project-transfer-service.test.ts` (extend, reuse its storage mock) | `loadSampleProject()` on empty storage returns `{added: 1}` and stores one project with the sample name and `appVersion === APP_VERSION`; with an unrelated existing project, that project is unchanged and the count is 2. |
| 5 | Unit | same file | With a project already named like the sample: returns `{skipped: 1}`, stored project unchanged (deep equal). |
| 1, 2, 8, 9 | E2E | `e2e/project-lifecycle.spec.ts` (extend; `beforeEach` already clears storage) | Hero shows the button (`getByRole('button', {name: 'Load a sample project'})`); click -> card with the sample name visible, hero hidden; open the card -> view shows the API Green Score result, switch to EROOM -> score shown; delete from view -> back on `/`, hero and button visible again. Runs on the existing desktop and mobile projects. |
| 10 | Manual (quality agent) | `npm run build` | `dist/` contains a separate chunk with the sample data; the dashboard entry chunk does not contain the sample name string. |

## 6. Quality impact

- **Page weight / client JS**: dashboard entry chunk grows by a few hundred bytes (button handler, function, dynamic import stub). The sample data chunk (estimated 3-5 KB raw, about 1 KB gzip, not measured) is fetched only on click. No new dependency, no new HTTP request on page load.
- **DOM**: +1 button, +1 short paragraph in the hero.
- **a11y**: native `<button type="button">` with visible text label, existing `.btn` focus styles; result shown through the existing toast. Finding: `src/utils/toast.ts` sets no `aria-live` / `role="status"` (grep found none), so toasts (import results included) are not announced to screen readers. Pre-existing gap, out of scope here; see Q6.
- **Responsive**: CTAs container is already `flex flex-wrap gap-3 justify-center`; three buttons wrap on mobile. Check no horizontal scroll at 320 px.
- **Dark / light theme**: only existing `btn-secondary` and `text-muted` classes.
- **Desktop (Tauri)**: same code path (WebView LocalStorage); dynamic import resolves from the bundled `dist`, no network, no new capability.

## 7. Open questions

- **Q1. How the sample appears.** Chosen: explicit button on the welcome hero (opt-in, user data never written without a click, no storage flag, reuses import). Rejected alternatives:
  - (a) Auto-seed on first visit when storage is empty: the demo shows a result with zero clicks, which matches the issue wording best, but it writes a fake project into every new user's storage (web and desktop), needs a "sample already seeded/dismissed" storage key so deletion is respected, and breaks the existing E2E tests that expect the empty welcome hero.
  - (b) Read-only demo route (e.g. `/projects/sample`): never touches user storage, but `view.astro` reads from storage client-side, so it needs a second data path or a duplicated page.
  - (c) Ship the sample as a downloadable JSON file to import: zero code, but too hidden for a demo.
  Does the button satisfy "show at least one simulation on the demo website", or do you want (a), possibly restricted to the web build (not Tauri)?
- **Q2. Content of the sample.** One project with both frameworks (chosen) or two separate projects (one per framework, which also makes the dashboard bar chart less empty)? Target grades B (API Green Score) and C (EROOM) are a proposal; confirm, and confirm the fictional name ("Sample project: Weather API").
- **Q3. Button on the non-empty dashboard.** Out of scope here (only on the welcome hero). Add it next to Export/Import too?
- **Q4. After loading:** stay on the dashboard (chosen) or redirect to the sample's project view?
- **Q5. EROOM answers realism.** Answers are fictional; should someone from the team (EROOM/Boavizta-aware) review them, or is "fictional, consistent score" enough for a demo?
- **Q6. Toast announcement.** Toasts are not a live region today. Fix it in this issue (one attribute in `toast.ts`) or open a separate a11y issue?

## 8. Revisions

- **Card link accessible name (implementation phase).** The pre-written E2E tests open the sample with `#projectsGrid a` filtered by the project name, but the stretched card link only held "View Details" / "View Project" (and an `aria-label` without the name). Human decision: extend the plan rather than edit the tests, by putting the project name in the card link. A first attempt with the name in the link's sr-only text duplicated the name in the card, so `getByText(<name>)` matched two elements and existing tests failed in strict mode. Final form (accessible card pattern): in `ProjectCard.astro` the link moves into the card heading and wraps the project name (`<h2><a class="project-card-link after:absolute after:inset-0">`, sr-only prefix "View project details: " + `.project-name`), its `::after` still covers the whole card, and the redundant `aria-label` is removed. Accessible name: "View project details: <name>", unique per card (WCAG 2.4.4). `populateCard` (`src/utils/ui.ts`, the only render path) is unchanged: it already sets `.project-name` and the link `href`. No test or code relied on the old link text.
- **Pre-existing E2E failures.** `e2e/audit-eroom.spec.ts` (3 tests x 2 projects, `#introModal` intercepting clicks) fails without this change too. Human decision: out of scope, not blocking.
