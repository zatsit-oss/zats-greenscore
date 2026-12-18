# Feature: Project management

## Description

Project management allows users to create, track, back up and delete projects. A project holds at most one evaluation per framework (API Green Score, EROOM).

## Data model

### Project interface

Source: `src/types/project.ts` and `src/types/evaluation.ts`.

```typescript
interface Project {
  id: string              // Unique UUID
  name: string            // Project/API name
  description: string     // Description
  createdAt: string       // Creation date (ISO 8601)
  updatedAt: string       // Last modification date
  evaluations: Partial<Record<EvaluationType, Evaluation>>  // One per framework
  appVersion?: string     // App version that last modified the project
}

interface Evaluation {
  type: EvaluationType              // "apigreenscore" | "eroom"
  status: EvaluationStatus          // "in_progress" | "completed"
  answers: EvaluationAnswers
  score: number | null
  ranking: ProjectRanking | null    // A-E
  startedAt: string
  completedAt?: string
  answeredQuestions?: number
  totalQuestions?: number
  preliminaryScore?: number | null  // EROOM quick diagnosis score
}
```

## Storage

### Web version
- Browser **LocalStorage**
- Key `projects`: JSON array of projects
- Key `storageVersion`: storage format version (currently `2`, `CURRENT_STORAGE_VERSION` in `src/types/storage.ts`)
- Data from the first format (legacy keys `inProgress` and `Completed`) is migrated automatically on first load

### Desktop version (Tauri)
- Same mechanism via LocalStorage
- Persistence handled by the WebView

### Current limitations
- No synchronization across devices
- No cloud backup: the JSON export (see below) is the only backup
- Data tied to the browser/profile

## Features

### Project creation

1. Click on "+ New Project" (navigation bar) or "+ Create your first project" (empty dashboard)
2. Enter the name and the description (both required)
3. Select the evaluation type (API Green Score or EROOM)
4. The ID and dates are generated, and the questionnaire of the chosen framework opens

### Project list (dashboard)

- Display of all projects that have at least one evaluation, in storage order (no sorting)
- Filter by evaluation type
- Each card shows one score badge per evaluation type
- Actions: open the project (the whole card is a link), delete (with confirmation)

### Project view

- Shows the evaluation selected with the evaluation type selector
- Starts or continues the questionnaire of that evaluation type, so a second framework can be added to an existing project
- Name and description cannot be edited (no edit feature)

### Status

- Each evaluation is `in_progress` or `completed`
- A project is shown as completed only when all of its evaluations are completed

### Deleting a project

- From the dashboard card or the project view
- Confirmation required
- Permanent deletion (no trash bin)

### Export and import (backup)

- "Export projects" on the dashboard downloads all projects as `greenscore-projects-YYYY-MM-DD.json` (`src/services/project-transfer-service.ts`)
- "Import projects" (dashboard, or empty-dashboard hero) accepts that file or pasted JSON; entries without the minimal project structure are ignored, and nothing is written if no valid project is found
- Projects whose name already exists trigger a single choice for all of them: overwrite, skip existing, or cancel the import

### Sample project

- The welcome hero (empty dashboard) offers a "Load a sample project" button
- The sample (`src/data/sample-project.ts`) is one project with fictional answers: a completed API Green Score evaluation (grade B) and a completed EROOM evaluation (grade C, quick diagnosis filled)
- Its data is loaded lazily on click and added through the import merge, stamped with the current app version
- It is a normal project: its evaluations can be continued, and it can be exported and deleted; it is skipped if a project with the same name already exists

## User journey

### First launch
```
Home → No project → hero with "+ Create your first project", "Import projects" and "Load a sample project"
```

### User with projects
```
Home → Project list → Project view → Questionnaire
```

### Navigation
```
/                                   → Home (project list or welcome hero)
/projects/new                       → Project creation
/projects/view?id=<id>              → Project view (optional &evaluationType=)
/audit-apigreenscore?projectId=<id> → API Green Score questionnaire
/audit-eroom?projectId=<id>         → EROOM questionnaire
/doc, /about                        → User guide, about page
```

## Business rules

1. **Name uniqueness**: Not enforced on creation (several projects can have the same name). Import and the sample project use the name to detect duplicates
2. **Deletion**: Always possible, even for a completed project
3. **Score**: Computed per evaluation; see [scoring.md](scoring.md)

## User interface

### Project card (list)

Source: `src/components/ProjectCard.astro`.

- Project name (link to the project view, accessible name "View project details: <name>")
- Description
- One score badge per evaluation type
- Delete button

## Future improvements

- [ ] Project duplication (template)
- [x] Export/Import of projects (JSON)
- [ ] Tags and categorization
- [ ] Search (a filter by evaluation type exists)
- [ ] Archiving (soft delete)
- [ ] Cloud storage backend
- [ ] Project sharing (read-only)
- [ ] Evaluation versioning
- [ ] Editing a project's name and description
