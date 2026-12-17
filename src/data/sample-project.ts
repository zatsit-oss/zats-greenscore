/**
 * Sample project offered on the empty dashboard (issue #35).
 *
 * Fictional answers. Stored scores are precomputed so the dashboard bundle does
 * not need the question JSON files; tests/unit/data/sample-project.test.ts
 * checks they match what the scoring utils compute from the answers.
 */

import type {Project} from '../types/project';
import {EvaluationStatus, EvaluationType} from '../types/evaluation';
import {ProjectRanking} from '../types/common';

const CREATED_AT = '2026-01-15T09:00:00.000Z';
const COMPLETED_AT = '2026-01-15T10:30:00.000Z';

export const SAMPLE_PROJECT: Project = {
    id: 'sample-project',
    name: 'Sample project: Weather API',
    description: 'Demo project with fictional answers to show a completed evaluation. You can delete it.',
    createdAt: CREATED_AT,
    updatedAt: COMPLETED_AT,
    evaluations: {
        [EvaluationType.API_GREEN_SCORE]: {
            type: EvaluationType.API_GREEN_SCORE,
            status: EvaluationStatus.COMPLETED,
            answers: {
                AR01: true, AR02: true, AR03: true, AR04: true,
                DE01: true, DE02: true, DE03: false, DE04: true, DE05: true, DE06: false,
                DE07: true, DE08: true, DE09: false, DE10: true, DE11: false,
                US01: true, US02: true, US03: false, US04: true, US05: false,
                US06: 2,
                US07: 30,
                LO01: false
            },
            score: 63,
            ranking: ProjectRanking.B,
            startedAt: CREATED_AT,
            completedAt: COMPLETED_AT
        },
        [EvaluationType.EROOM]: {
            type: EvaluationType.EROOM,
            status: EvaluationStatus.COMPLETED,
            answers: {
            // Category 0
            '0.1': 4,
            '0.2': 3,
            '0.3': 3,
            '0.4': 2,
            '0.5': 4,
            '0.6': 3,
            '0.7': 4,
            '0.8': 3,
            '0.9': 5,
            '0.10': 3,
            '0.11': 4,
            '0.12': 2,
            '0.13': 3,
            '0.14': 4,
            '0.15': 3,
            '0.16': 4,
            // Category 1
            '1.1': 'strength_confirmed',
            '1.2': 'improvement_potential',
            '1.3': 'strength_confirmed',
            '1.4': 'strength_confirmed',
            '1.5': 'not_applicable',
            '1.6': 'strength_confirmed',
            '1.7': 'improvement_potential',
            '1.8': 'strength_confirmed',
            '1.9': 'improvement_potential',
            '1.10': 'improvement_potential',
            '1.11': 'strength_confirmed',
            '1.12': 'improvement_potential',
            '1.13': 'strength_confirmed',
            '1.14': 'strength_confirmed',
            '1.15': 'improvement_potential',
            '1.16': 'strength_confirmed',
            // Category 2
            '2.1': 'improvement_potential',
            '2.2': 'strength_confirmed',
            '2.3': 'improvement_potential',
            '2.4': 'improvement_potential',
            '2.5': 'strength_confirmed',
            // Category 3
            '3.1': 'strength_confirmed',
            '3.2': 'strength_confirmed',
            '3.3': 'improvement_potential',
            '3.4': 'strength_confirmed',
            '3.5': 'improvement_potential',
            '3.6': 'strength_confirmed',
            '3.7': 'not_applicable',
            '3.8': 'improvement_potential',
            // Category 4
            '4.1': 'improvement_potential',
            '4.2': 'improvement_potential',
            '4.3': 'strength_confirmed',
            '4.4': 'improvement_potential',
            '4.5': 'strength_confirmed',
            '4.6': 'strength_confirmed',
            // Category 5
            '5.1': 'improvement_potential',
            '5.2': 'strength_confirmed',
            '5.3': 'improvement_potential',
            '5.4': 'strength_confirmed',
            '5.5': 'improvement_potential',
            '5.6': 'improvement_potential',
            '5.7': 'strength_confirmed',
            '5.8': 'improvement_potential',
            '5.9': 'not_applicable',
            // Category 6
            '6.1': 'moderate_effort',
            '6.2': 'easy_to_change',
            '6.3': 'hard_to_change',
            '6.4': 'moderate_effort',
            '6.5': 'easy_to_change',
            '6.6': 'moderate_effort',
            '6.7': 'hard_to_change',
            '6.8': 'not_applicable',
            '6.9': 'easy_to_change',
            '6.10': 'moderate_effort'
            },
            score: 51,
            ranking: ProjectRanking.C,
            startedAt: CREATED_AT,
            completedAt: COMPLETED_AT,
            answeredQuestions: 54,
            totalQuestions: 54,
            preliminaryScore: 41
        }
    }
};
