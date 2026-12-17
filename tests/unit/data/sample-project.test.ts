import {describe, it, expect} from 'vitest'
import {SAMPLE_PROJECT} from '../../../src/data/sample-project'
import surveyQuestions from '../../../src/data/apigreenscore-survey-questions.json'
import eroomData from '../../../src/data/eroom-data-model-1-1.json'
import {
  calculateProjectScore,
  getRankingScore,
  type Question,
  type Answers
} from '../../../src/utils/apigreenscore-scoring'
import {
  calculateEroomGlobalScore,
  calculateQuickDiagnosisScore,
  getEroomRanking,
  validateEroomCompletion,
  type EroomAnswers
} from '../../../src/utils/eroom-scoring'
import type {EroomCategory} from '../../../src/types/eroom'
import {EvaluationStatus, EvaluationType} from '../../../src/types/evaluation'
import {ProjectRanking} from '../../../src/types/common'

const apigsQuestions = surveyQuestions as Question[]
const eroomCategories = eroomData.categories as EroomCategory[]
const scoredCategories = eroomCategories.filter(c => c.includeInScore)
const quickDiagnosisCategory = eroomCategories.find(c => !c.includeInScore) as EroomCategory

// The stored scores are what the UI displays, so they must match what the
// scoring utils compute from the stored answers against the current data.
describe('SAMPLE_PROJECT', () => {
  describe('API Green Score evaluation', () => {
    const evaluation = SAMPLE_PROJECT.evaluations[EvaluationType.API_GREEN_SCORE]
    const answers = (evaluation?.answers ?? {}) as Answers

    it('is completed', () => {
      expect(evaluation?.status).toBe(EvaluationStatus.COMPLETED)
    })

    it('answers every API Green Score question', () => {
      const missing = apigsQuestions.map(q => q.id).filter(id => !(id in answers))
      expect(missing).toEqual([])
    })

    it('stores the score computed from its answers', () => {
      expect(evaluation?.score).toBe(calculateProjectScore(answers, apigsQuestions).avg)
    })

    it('stores the ranking computed from its answers', () => {
      expect(evaluation?.ranking).toBe(getRankingScore(answers, apigsQuestions))
    })

    it('is ranked B', () => {
      expect(getRankingScore(answers, apigsQuestions)).toBe(ProjectRanking.B)
    })
  })

  describe('EROOM evaluation', () => {
    const evaluation = SAMPLE_PROJECT.evaluations[EvaluationType.EROOM]
    const answers = (evaluation?.answers ?? {}) as EroomAnswers

    it('is completed', () => {
      expect(evaluation?.status).toBe(EvaluationStatus.COMPLETED)
    })

    it('answers every EROOM question, quick diagnosis included', () => {
      const allIds = eroomCategories.flatMap(c => c.questions.map(q => q.id))
      const missing = allIds.filter(id => answers[id] === undefined || answers[id] === null)
      expect(missing).toEqual([])
    })

    it('is complete according to the scored categories validation', () => {
      expect(validateEroomCompletion(answers, scoredCategories).isComplete).toBe(true)
    })

    it('stores the global score computed from its answers', () => {
      expect(evaluation?.score).toBe(calculateEroomGlobalScore(answers, eroomCategories).globalScore)
    })

    it('stores the ranking computed from its score', () => {
      const {globalScore} = calculateEroomGlobalScore(answers, eroomCategories)
      expect(evaluation?.ranking).toBe(getEroomRanking(globalScore))
    })

    it('is ranked C', () => {
      const {globalScore} = calculateEroomGlobalScore(answers, eroomCategories)
      expect(getEroomRanking(globalScore)).toBe(ProjectRanking.C)
    })

    it('stores the quick diagnosis score computed from its answers', () => {
      const {score} = calculateQuickDiagnosisScore(answers, quickDiagnosisCategory.questions)
      expect(evaluation?.preliminaryScore).not.toBeNull()
      expect(evaluation?.preliminaryScore).toBe(score)
    })

    it('stores answered and total question counts of the scored categories', () => {
      const validation = validateEroomCompletion(answers, scoredCategories)
      expect(evaluation?.answeredQuestions).toBe(validation.answeredQuestions)
      expect(evaluation?.totalQuestions).toBe(validation.totalQuestions)
    })
  })
})
