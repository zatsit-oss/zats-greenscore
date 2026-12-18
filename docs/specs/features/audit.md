# Feature: Audit Questionnaire

## Description

The audit questionnaire is the heart of the application. Two questionnaires are available, one per evaluation type: **API Green Score** (evaluates the eco-design of an API by answering questions organized by section) and **EROOM** (assesses the optimization potential of a digital service, see [EROOM Questionnaire](#eroom-questionnaire)). Sections below up to "Key Questions by Impact" describe the API Green Score questionnaire.

## Data Source

The questionnaire comes from the official API Green Score Excel file (`48_CAT_Sustainable_API_GreenScore_V1-2.xlsx`) and is stored in `src/data/apigreenscore-survey-questions.json`. The page is `src/pages/audit-apigreenscore.astro`.

## Questionnaire Structure

### Sections

| Section | No. of questions | Focus |
|---------|--------------|-------|
| Architecture | 4 | Structural choices (event-driven, deployment, scalability) |
| Design | 11 | API design (format, cache, tokens, filters) |
| Usage | 7 | Operation (versioning, pagination, monitoring) |
| Logs | 1 | Log management |

**Total: 23 questions**

### Structure of a Question

```typescript
interface SurveyQuestion {
  id: string           // E.g.: "AR01", "DE05"
  section: string      // Architecture, Design, Usage, Logs
  question: string     // Short title
  description: string  // Detailed description
  tooltip: string      // Explanation and best practices
  points: number       // Weighting (48 to 600 points)
  formula?: string     // Optional formula for numeric questions
}
```

### Answer Types

1. **Boolean questions** (the majority)
   - Yes = points awarded
   - No = 0 points

2. **Questions with a formula** (US06, US07)
   - Numeric value entered
   - Points computed via the formula
   - Ex: US06 (Number of Consumers): `(x * 50) - 50`
   - Ex: US07 (Error rate): `(1 - (x / 100)) * 100`

## User Journey

1. The user selects an existing project or creates a new one
2. The questionnaire is displayed section by section
3. For each question:
   - The question and description are shown
   - A tooltip is available for more context
   - A Yes/No answer or a numeric input
4. Answers are saved automatically on every change (`saveAuditProgress` in `src/services/audit-service.ts`), so the audit can be resumed later
5. The score updates in real time
6. At the end, the final score and ranking are displayed

## Business Rules

### Score Calculation

```
Score = (Points obtained / Maximum points) * 100
```

- Maximum points = sum of all the `points` of the questions
- Points obtained = sum of the points of positive answers + points computed via formulas

### Ranking Determination

The A-E ranking is based on raw points, not on the percentage. See [Scoring System](scoring.md#step-3-assigning-the-ranking) (implementation: `src/utils/apigreenscore-scoring.ts`).

## Key Questions by Impact

### Highest impact (600 points)
- **DE01**: Lightweight exchange format (JSON vs XML)
- **LO01**: Log retention aligned with business need

### High impact (375 points)
- **AR01**: Event Driven architecture
- **AR02**: API deployed close to the consumer
- **AR03**: Avoid duplicated APIs
- **AR04**: Scalable infrastructure
- **US06**: Number of consumers (reuse)

## EROOM Questionnaire

### Data Source

The EROOM Optimization Framework (EOF v1.1, by Boavizta, license CC-BY-SA-4.0) is stored in `src/data/eroom-data-model-1-1.json`. Questions, answers and scoring are kept as in the original Google Sheets file; only the format changed.

The page is `src/pages/audit-eroom.astro`. EROOM-specific components live in `src/components/audit/eroom/`:
- `EroomSection.astro`: one category (step) of the questionnaire
- `EroomQuestion.astro`: one question with its answer options
- `EroomImpactBadge.astro`: badge showing the impact level (Decisive, Significant, Moderate)

### Structure

| Step | Category | No. of questions | Answer scale |
|------|----------|------------------|--------------|
| 0 | Quick Diagnosis | 16 | Numeric 1-5, one label per value |
| 1 | Product | 16 | Standard statuses |
| 2 | Architecture | 5 | Standard statuses |
| 3 | Infrastructure | 8 | Standard statuses |
| 4 | Storage & Data | 6 | Standard statuses |
| 5 | Algo & Code | 9 | Standard statuses |
| 6 | Ease of change | 10 | Ease of change statuses |

**Total: 70 questions** (16 in the quick diagnosis, 54 in the advanced diagnosis).

Each question has an `impactLevel` (Decisive, Significant or Moderate) and an `impactWeight` (3, 2 or 1). Advanced diagnosis questions may also have an `additionalExplanation` and `waysOfEvaluation` text.

### Answer Options

- **Quick diagnosis** (category 0): a value from 1 to 5 (some questions, such as 0.13, offer only 1, 3 and 5), each with its own label (`evaluationScale` of the question).
- **Standard** (categories 1-5): To Evaluate, Evaluation in progress, Strength confirmed, Improvement potential, Not applicable (UI labels from `STANDARD_ANSWER_OPTIONS` in `src/types/eroom.ts`).
- **Ease of change** (category 6): To Evaluate, Evaluation in progress, Easy to change, Moderate effort, Hard to change, Not applicable.

See the [glossary](../glossary.md#answer-statuses) for the stored values.

### Quick Diagnosis vs Advanced Diagnosis

1. An intro modal opens the questionnaire on the quick diagnosis (step 0).
2. On step 0, the "Quick Evaluate" button saves the answers and the quick diagnosis score (`preliminaryScore`), then shows a result modal with the score and a recommendation (see [scoring](scoring.md#quick-diagnosis-score)).
3. From that modal, the user can "Continue Advanced Diagnosis" (steps 1-6) or go "Back to Project". The quick diagnosis is not blocking (`blocking: false` in `src/types/evaluation.ts`).
4. When the project already has a quick diagnosis score, the intro modal is skipped and the questionnaire opens on step 1. Note: submitting the evaluation always stores a `preliminaryScore` (0 when no quick diagnosis answer exists, `finalizeEroomEvaluation` in `src/services/evaluation-service.ts`), so after any submit the intro is skipped even if the quick diagnosis was never done.

Steps can also be reached directly by clicking the stepper.

### Saving Progress

- Answers are saved automatically on every change (`saveEroomProgressiveScore` in `src/services/evaluation-service.ts`). Each save also recomputes the global score, the ranking and the answered/total counters over the scored categories (1-6).
- On submit, `finalizeEroomEvaluation` validates completeness over the scored categories (1-6, the quick diagnosis is not required): the evaluation is marked `completed` only when every one of these questions has an answer other than To Evaluate or Evaluation in progress (Not applicable counts as answered); otherwise it stays `in_progress` and a message gives the number of remaining questions. The user is then redirected to the project view.

## Future Improvements

- [ ] "Quick audit" mode with essential questions only
- [ ] Comparison between versions of the same project
- [ ] Personalized recommendations based on the answers
