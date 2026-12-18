# Feature: Scoring System

## Description

The scoring system calculates the eco-design score in real time based on the survey answers. Each evaluation type has its own algorithm: the sections below up to "Score display" describe **API Green Score**; see [EROOM scoring](#eroom-scoring) for EROOM.

## Calculation algorithm

### Step 1: Calculating points per question

For each answered question:

```typescript
function calculateQuestionPoints(question: SurveyQuestion, answer: Answer): number {
  if (typeof answer === 'boolean') {
    // Boolean question: points if true, 0 otherwise
    return answer ? question.points : 0
  }

  if (typeof answer === 'number' && question.formula) {
    // Question with a formula: evaluate the formula
    // E.g.: "(x * 50) - 50" with x = entered value
    return evaluateFormula(question.formula, answer)
  }

  return 0
}
```

### Step 2: Calculating the overall score

```typescript
function calculateScore(answers: Record<string, Answer>): number {
  const totalPoints = questions.reduce((sum, q) => sum + q.points, 0)
  const earnedPoints = questions.reduce((sum, q) => {
    const answer = answers[q.id]
    return sum + calculateQuestionPoints(q, answer)
  }, 0)

  return (earnedPoints / totalPoints) * 100
}
```

### Step 3: Assigning the ranking

The A-E ranking follows the official API Green Score grid, based on **raw points** (maximum achievable: 6000 points):

| Grade | Label | Raw points | Normalized score |
|-------|-------|------------|------------------|
| A | Excellent | ≥ 6000 | 100% |
| B | Acceptable | ≥ 3000 | 50-99% |
| C | Average | ≥ 2000 | 33-49% |
| D | Poor | ≥ 1000 | 17-32% |
| E | Very Poor | < 1000 | 0-16% |

```typescript
function getRankingScore(points: number): Ranking {
  if (points >= 6000) return 'A'
  if (points >= 3000) return 'B'
  if (points >= 2000) return 'C'
  if (points >= 1000) return 'D'
  return 'E'
}
```

> **Note**: the displayed score is normalized as a percentage of the maximum (`points / 6000 × 100`) for simplicity. The **letter**, however, is calculated on the **raw points**: an A therefore requires the maximum score (100%).

## Point distribution

### By section

| Section | Total points | % of score |
|---------|--------------|------------|
| Architecture | 1,500 | ~28% |
| Design | 2,400 | ~45% |
| Usage | 1,500 | ~28% |
| Logs | 600 | ~11% |

*Note: The percentages are approximate because some questions use formulas.*

### By impact level

| Level | Points | Questions |
|-------|--------|-----------|
| Very high | 600 | DE01, LO01 |
| High | 375-480 | AR01-AR04, DE03, US06 |
| Medium | 150-360 | DE02, DE07, DE09, US02-US05, US07 |
| Low | 48-120 | DE04-DE06, DE08, DE10-DE11, US01 |

## Special formulas

### US06 - Number of consumers
```
Points = (x * 50) - 50
```
- x = number of distinct consumers
- 1 consumer → 0 points
- 2 consumers → 50 points
- 5 consumers → 200 points
- Theoretical max: 375 points (capped)

### US07 - Error rate
```
Points = (1 - (x / 100)) * 100
```
- x = error rate as a percentage
- 0% errors → 100 points
- 10% errors → 90 points
- 50% errors → 50 points
- 100% errors → 0 points

## Score display

### Numeric score
- Displayed in real time during the questionnaire
- Format: `XX.X / 100` or `XX%`

### Visual ranking
- Displays the letter (A-E)
- Associated color code:
  - A: Dark green
  - B: Light green
  - C: Yellow/Orange
  - D: Dark orange
  - E: Red

### Score per section
- Optional breakdown showing the score per section
- Helps identify areas for improvement

## EROOM scoring

Source of truth: `src/utils/eroom-scoring.ts` (tests: `tests/unit/utils/eroom-scoring.test.ts`). The `metadata.scoring` block of `src/data/eroom-data-model-1-1.json` describes the same rules and states that the code is authoritative.

The EROOM score is an **optimization potential** from 0 to 100: **the higher the score, the more room for improvement** (the opposite of the API Green Score).

### Scoring weights

Each question has an impact weight in the data model (Decisive = 3, Significant = 2, Moderate = 1). The score uses a derived scoring weight, `(impactWeight + 1) / 2`, which matches the reference EOF spreadsheet:

| Impact level | Impact weight | Scoring weight |
|--------------|---------------|----------------|
| Decisive | 3 | 2 |
| Significant | 2 | 1.5 |
| Moderate | 1 | 1 |

> **Note**: some descriptive fields of `metadata.scoring` still use the raw impact weight: `scoreValue: "impactWeight"`, `maxScorePerQuestion`, and the ease-of-change rules (`"impactWeight * 0.75"`, etc.). Its `formula` field does not express the rule that unanswered questions count in the maximum either. The `referenceImplementation` field of the same block and the code use the derived 2/1.5/1 weights and the rules described here.

### Category score (categories 1-6)

For each category, `calculateCategoryScore` sums an earned score and a maximum:

- **Excluded from the calculation** (neither earned nor maximum): `not_applicable`, `to_evaluate`, `evaluation_in_progress`.
- **Every other question counts in the maximum** with its scoring weight, **including unanswered (blank) questions**: they represent untapped optimization potential, so a partially answered category gets a low score.
- **Earned score, standard categories (1-5)**:
  - `improvement_potential`: full scoring weight
  - `strength_confirmed`: 0
- **Earned score, Ease of change (category 6)**:
  - `easy_to_change`: 0.75 x scoring weight
  - `moderate_effort`: 0.5 x scoring weight
  - `hard_to_change`: 0.25 x scoring weight

```
Category score = round(earned / maximum x 100)   (0 if maximum = 0)
```

### Global score

The global score pools earned and maximum scores over the **standard categories 1-5** (it is not an average of the category percentages):

```
Global score = round(sum of earned / sum of maximum x 100)   over categories 1-5
```

- The quick diagnosis (category 0, `includeInScore: false`) is not part of it.
- **Ease of change** (category 6) is computed with the other categories but **excluded from the global score**: it is shown separately, as an axis of the radar chart on the project view (which plots categories 1-6), to help prioritize the optimizations.
- The global score is recomputed on every saved answer (`saveEroomProgressiveScore`) and on submit (`finalizeEroomEvaluation`).
- The advanced summary (score and radar) is only shown on the project view once at least one question of categories 1-6 has an answer (`hasAdvancedAnswers`).

### Worked examples (from the tests)

One category with three questions: q1 Decisive (scoring weight 2), q2 Significant (1.5), q3 Moderate (1).

| q1 | q2 | q3 | Earned | Maximum | Score |
|----|----|----|--------|---------|-------|
| improvement_potential | strength_confirmed | improvement_potential | 2 + 0 + 1 = 3 | 4.5 | 67 |
| improvement_potential | not_applicable | strength_confirmed | 2 | 2 + 1 = 3 | 67 |
| improvement_potential | blank | blank | 2 | 4.5 | 44 |
| evaluation_in_progress | improvement_potential | strength_confirmed | 1.5 | 1.5 + 1 = 2.5 | 60 |
| strength_confirmed | strength_confirmed | strength_confirmed | 0 | 4.5 | 0 |
| hard_to_change (Ease of change) | moderate_effort | easy_to_change | 0.5 + 0.75 + 0.75 = 2 | 4.5 | 44 |

Global score across two standard categories with one Moderate question each: `improvement_potential` (earned 1, max 1) and `strength_confirmed` (earned 0, max 1) give 1 / 2 = **50**.

### Interpretation

`getScoreInterpretation` (thresholds in `src/utils/eroom-scoring.ts`, `INTERPRETATION_THRESHOLDS`):

| Score | Level | Description |
|-------|-------|-------------|
| 0-25 | Mature | Very mature service, few optimizations needed |
| 26-50 | Moderate | Some improvement opportunities identified |
| 51-75 | Significant | Significant optimization potential |
| 76-100 | High | High optimization potential - high priority |

Bounds are inclusive (`score <= 25`, `<= 50`, `<= 75`). The `/doc` page uses the same thresholds (0-25%, 25-50%, 50-75%, 75-100%, from `src/data/doc-content.json`), with slightly different wording for some levels.

### Ranking (A-E)

`getEroomRanking` maps the global score to a letter; since a lower score is better, the scale is inverted compared to the API Green Score:

| Global score | Ranking |
|--------------|---------|
| 0-20 | A |
| 21-40 | B |
| 41-60 | C |
| 61-80 | D |
| 81-100 | E |

### Quick diagnosis score

The quick diagnosis (category 0, 16 questions on a 1-5 scale) has its own score, `calculateQuickDiagnosisScore`, stored as `preliminaryScore` on the evaluation:

```
Quick diagnosis score = round(sum of (5 - answer) / (number of questions x 4) x 100)
```

- In the code, an answer of 1 counts as full optimization potential (4 out of 4) and an answer of 5 as none (0 out of 4). The labels of the 1-5 scale do not all point in the same direction across questions; whether EOF intends 5 to always mean "no potential" is not verified against the EOF sheet.
- Unanswered questions (and values outside 1-5) add 0 potential but still count in the denominator.
- Example from the tests: answers 3, 4 and 5 on three questions give (2 + 1 + 0) / 12 = **25**.

The recommendation shown after the quick diagnosis uses the thresholds of the EROOM `preliminary` config in `src/types/evaluation.ts` (`thresholds: { low: 25, high: 50 }`):

| Quick diagnosis score | Recommendation |
|-----------------------|----------------|
| 0-25 | Service appears mature. Advanced diagnosis is optional. |
| 26-50 | Moderate optimization potential. Advanced diagnosis recommended. |
| 51-100 | Significant optimization potential. Advanced diagnosis strongly recommended. |

The quick diagnosis is not blocking: the advanced diagnosis is always available.

## Implementation

The scoring code is located in `src/utils/apigreenscore-scoring.ts` (and `src/utils/eroom-scoring.ts` for EROOM).

## Future improvements

- [ ] Score history for a project
- [ ] Progress charts
- [ ] Comparison with the average of all projects
- [ ] Export of the scoring details
