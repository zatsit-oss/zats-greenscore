# Glossary

Business and technical terms used in the project.

## API Green Score Terms

### Green Score
Overall eco-design score of an API, expressed on a scale from 0 to 100. The higher the score, the better the eco-design.

### Ranking
Ranking letter based on the score:
- **A**: Excellent (high score)
- **B**: Good
- **C**: Average
- **D**: Needs improvement
- **E**: Poor (low score)

### Section
Category grouping several questions of the questionnaire:
- **Architecture**: Architectural choices (event-driven, location, scalability)
- **Design**: API design (format, cache, tokens, filters)
- **Usage**: Usage and operation (versioning, pagination, monitoring)
- **Logs**: Log management (retention, volume)

### Points
Weighting of a question in the score calculation. Each question has an associated number of points reflecting its importance in eco-design.

## EROOM Terms

### EOF / EROOM
**EOF** (EROOM Optimization Framework) is the evaluation framework published by Boavizta (version 1.1, CC-BY-SA-4.0). In the application it is the **EROOM** evaluation type (`eroom`). Its data model is stored in `src/data/eroom-data-model-1-1.json`.

### Optimization potential
What the EROOM score measures, as a percentage (0-100). Unlike the Green Score, **a higher score is worse**: it means more room for improvement. A low score means an already mature or efficient service.

### Quick diagnosis (preliminary diagnosis)
Category 0 of EOF: 16 questions answered on a numeric scale from 1 to 5 (some questions offer only 1, 3 and 5), each value having its own label. It produces a separate quick diagnosis score (stored as `preliminaryScore` on the evaluation) and a recommendation on whether to run the advanced diagnosis. It is not part of the global EROOM score. In the code, the generic concept is a "preliminary" step (`PreliminaryConfig` in `src/types/evaluation.ts`) whose label is "Quick Diagnosis".

### Advanced diagnosis
Categories 1 to 6 of EOF, answered with qualitative statuses (see below):
- **Product** (16 questions)
- **Architecture** (5 questions)
- **Infrastructure** (8 questions)
- **Storage & Data** (6 questions)
- **Algo & Code** (9 questions)
- **Ease of change** (10 questions): how hard it would be to apply the optimizations. It is scored separately and excluded from the global score, to help prioritize.

### Impact level
Importance of an EROOM question: **Decisive** (weight 3), **Significant** (weight 2) or **Moderate** (weight 1). See [scoring](features/scoring.md#eroom-scoring) for how weights are used.

### Answer statuses
Categories 1 to 5 (`StandardAnswer` in `src/types/eroom.ts`):
- `to_evaluate`: To Evaluate (not yet evaluated)
- `evaluation_in_progress`: Evaluation in progress
- `strength_confirmed`: Strength confirmed (no improvement potential)
- `improvement_potential`: Improvement potential identified
- `not_applicable`: Not applicable to this project

Category 6, Ease of change (`EaseOfChangeAnswer`):
- `to_evaluate`, `evaluation_in_progress`, `not_applicable` (same meaning as above)
- `easy_to_change`: Easy to change
- `moderate_effort`: Moderate effort
- `hard_to_change`: Hard to change

`to_evaluate` and `evaluation_in_progress` are "pending" statuses: they do not count as answered when checking completeness.

### Interpretation level
Label given to an EROOM score: **Mature** (0-25), **Moderate** (26-50), **Significant** (51-75), **High** (76-100).

### EROOM ranking
A-E letter derived from the global EROOM score. Since a lower score is better, **A** means a score of 20 or less and **E** a score above 80 (see [scoring](features/scoring.md#eroom-scoring)).

## Technical Terms

### Audit
Evaluation session of a project via the questionnaire. An audit produces a score and a ranking.

### Project
Entity representing an API or a digital service to evaluate. Contains the metadata (name, description, dates, app version) and at most one evaluation per evaluation type (`evaluations: Partial<Record<EvaluationType, Evaluation>>`, see `src/types/project.ts`).

### Evaluation type
Framework used to evaluate a project: `apigreenscore` (API Green Score) or `eroom` (EROOM), see `EvaluationType` in `src/types/evaluation.ts`.

### Evaluation
Result of one framework for one project: answers, status (`in_progress` or `completed`), score, ranking, progress counters and, for EROOM, the quick diagnosis score (`preliminaryScore`).

### Sample project
Demo project with fictional answers ("Sample project: Weather API"), defined in `src/data/sample-project.ts`. It contains a completed API Green Score evaluation and a completed EROOM evaluation. It is offered on the empty dashboard through the "Load a sample project" button and can be deleted like any other project.

### Answer
Answer to a question of the API Green Score questionnaire (EROOM answers are described in [Answer statuses](#answer-statuses)). Can be:
- **Boolean**: Yes/No (is the practice applied?)
- **Numeric**: Numeric value (e.g.: error rate, number of consumers)

### Formula
Some questions use a formula to calculate the points based on the numeric value entered. E.g.: `(x * 50) - 50` for the number of consumers.

## Evaluated Best Practices

### Event Driven Architecture (AR01)
Event-based architecture to avoid excessive polling.

### Cache
Caching mechanism to reduce unnecessary requests and preserve resources.

### Opaque Token
Opaque authentication token (vs JWT), lighter and more secure.

### Pagination
Mechanism allowing to limit the volume of data returned per request.

### Filtering
Ability to filter the returned data to retrieve only what is needed.
