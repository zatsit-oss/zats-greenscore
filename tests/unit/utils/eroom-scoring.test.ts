import { describe, it, expect } from 'vitest'
import {
  calculateCategoryScore,
  calculateQuickDiagnosisScore,
  calculateEroomGlobalScore,
  getScoreInterpretation,
  getEroomRanking,
  hasAdvancedAnswers,
  validateEroomCompletion
} from '../../../src/utils/eroom-scoring'
import type { EroomCategory } from '../../../src/types/eroom'
import { ProjectRanking } from '../../../src/types/common'

// ============================================================================
// TEST FIXTURES
// ============================================================================

const makeCategory = (overrides: Partial<EroomCategory> = {}): EroomCategory => ({
  id: '1',
  name: 'Test Category',
  icon: '🔧',
  description: 'Test',
  includeInScore: true,
  evaluationScaleType: 'standard',
  questions: [
    { id: 'q1', criteria: 'Q1', impactLevel: 'Decisive', impactWeight: 3 },
    { id: 'q2', criteria: 'Q2', impactLevel: 'Significant', impactWeight: 2 },
    { id: 'q3', criteria: 'Q3', impactLevel: 'Moderate', impactWeight: 1 }
  ],
  ...overrides
})

const makeEaseOfChangeCategory = (): EroomCategory => makeCategory({
  id: '6',
  name: 'Ease of Change',
  evaluationScaleType: 'easeOfChange'
})

const makeQuickDiagnosisCategory = (): EroomCategory => makeCategory({
  id: '0',
  name: 'Quick Diagnosis',
  includeInScore: false,
  evaluationScaleType: 'quickDiagnosis'
})

// ============================================================================
// calculateCategoryScore
// ============================================================================

describe('calculateCategoryScore', () => {
  it('returns 0 when no answers are provided', () => {
    const result = calculateCategoryScore({}, makeCategory())
    expect(result.score).toBe(0)
    expect(result.answeredQuestions).toBe(0)
    expect(result.totalQuestions).toBe(3)
  })

  it('returns 0 when all answers are to_evaluate', () => {
    const answers = { q1: 'to_evaluate' as const, q2: 'to_evaluate' as const, q3: 'to_evaluate' as const }
    const result = calculateCategoryScore(answers, makeCategory())
    expect(result.score).toBe(0)
    expect(result.answeredQuestions).toBe(0)
  })

  it('calculates standard score with improvement_potential answers', () => {
    const answers = {
      q1: 'improvement_potential' as const, // scoringWeight 2
      q2: 'strength_confirmed' as const,    // scoringWeight 1.5, earned 0
      q3: 'improvement_potential' as const   // scoringWeight 1
    }
    const result = calculateCategoryScore(answers, makeCategory())
    // earned = 2 + 0 + 1 = 3, max = 2 + 1.5 + 1 = 4.5
    expect(result.earnedScore).toBe(3)
    expect(result.maxPossibleScore).toBe(4.5)
    expect(result.score).toBe(67) // Math.round(3/4.5 * 100)
    expect(result.answeredQuestions).toBe(3)
  })

  it('excludes not_applicable from the denominator (excludeFromMax)', () => {
    const answers = {
      q1: 'improvement_potential' as const, // scoringWeight 2
      q2: 'not_applicable' as const,        // excluded from score AND max
      q3: 'strength_confirmed' as const     // scoringWeight 1, earned 0
    }
    const result = calculateCategoryScore(answers, makeCategory())
    // earned = 2, max = 2 + 1 = 3 (not_applicable excluded from max)
    expect(result.earnedScore).toBe(2)
    expect(result.maxPossibleScore).toBe(3)
    expect(result.score).toBe(67) // Math.round(2/3 * 100)
    expect(result.answeredQuestions).toBe(3) // not_applicable still counts as actively answered
  })

  it('counts unanswered (blank) questions in the denominator', () => {
    // Only one question answered out of three: the two blanks stay in the max,
    // so a partially answered category yields a low score (the real-world bug).
    const answers = {
      q1: 'improvement_potential' as const // scoringWeight 2; q2, q3 left blank
    }
    const result = calculateCategoryScore(answers, makeCategory())
    // earned = 2, max = 2 + 1.5 + 1 = 4.5 (blanks included)
    expect(result.earnedScore).toBe(2)
    expect(result.maxPossibleScore).toBe(4.5)
    expect(result.score).toBe(44) // Math.round(2/4.5 * 100)
    expect(result.answeredQuestions).toBe(1)
  })

  it('excludes evaluation_in_progress from the calculation', () => {
    const answers = {
      q1: 'evaluation_in_progress' as const, // excluded from score AND max
      q2: 'improvement_potential' as const,   // scoringWeight 1.5
      q3: 'strength_confirmed' as const       // scoringWeight 1, earned 0
    }
    const result = calculateCategoryScore(answers, makeCategory())
    // earned = 1.5, max = 1.5 + 1 = 2.5 (evaluation_in_progress excluded)
    expect(result.earnedScore).toBe(1.5)
    expect(result.maxPossibleScore).toBe(2.5)
    expect(result.score).toBe(60) // Math.round(1.5/2.5 * 100)
    expect(result.answeredQuestions).toBe(2) // evaluation_in_progress not counted as actively answered
  })

  it('calculates ease of change scores correctly', () => {
    const category = makeEaseOfChangeCategory()
    const answers = {
      q1: 'hard_to_change' as const,   // 0.25 × scoringWeight 2 = 0.5
      q2: 'moderate_effort' as const,  // 0.5 × scoringWeight 1.5 = 0.75
      q3: 'easy_to_change' as const    // 0.75 × scoringWeight 1 = 0.75
    }
    const result = calculateCategoryScore(answers, category)
    // earned = 0.5 + 0.75 + 0.75 = 2, max = 2 + 1.5 + 1 = 4.5
    expect(result.earnedScore).toBe(2)
    expect(result.maxPossibleScore).toBe(4.5)
    expect(result.score).toBe(44) // Math.round(2/4.5 * 100)
  })

  it('returns all strengths confirmed as score 0', () => {
    const answers = {
      q1: 'strength_confirmed' as const,
      q2: 'strength_confirmed' as const,
      q3: 'strength_confirmed' as const
    }
    const result = calculateCategoryScore(answers, makeCategory())
    expect(result.score).toBe(0)
    expect(result.earnedScore).toBe(0)
    expect(result.maxPossibleScore).toBe(4.5) // scoringWeights: 2 + 1.5 + 1
  })
})

// ============================================================================
// calculateQuickDiagnosisScore
// ============================================================================

describe('calculateQuickDiagnosisScore', () => {
  const questions = makeQuickDiagnosisCategory().questions

  it('returns 0 when no answers are provided', () => {
    const result = calculateQuickDiagnosisScore({}, questions)
    expect(result.score).toBe(0)
    expect(result.answeredCount).toBe(0)
    expect(result.totalCount).toBe(3)
  })

  it('calculates optimization potential on 0-100 scale', () => {
    const answers = { q1: 3, q2: 4, q3: 5 }
    const result = calculateQuickDiagnosisScore(answers, questions)
    // potential = (5-3)+(5-4)+(5-5) = 2+1+0 = 3, max = 3*4 = 12
    // score = 3/12 * 100 = 25
    expect(result.score).toBe(25)
    expect(result.answeredCount).toBe(3)
  })

  it('treats unanswered questions as 0 potential', () => {
    const answers = { q1: 1, q2: null, q3: undefined as unknown as number }
    const result = calculateQuickDiagnosisScore(answers, questions)
    // potential = (5-1) = 4, max = 3*4 = 12
    // score = 4/12 * 100 = 33
    expect(result.score).toBe(33)
    expect(result.answeredCount).toBe(1)
  })

  it('ignores out of range values', () => {
    const answers = { q1: 0, q2: 6, q3: 2 }
    const result = calculateQuickDiagnosisScore(answers, questions)
    // only q3 valid: potential = (5-2) = 3, max = 3*4 = 12
    // score = 3/12 * 100 = 25
    expect(result.score).toBe(25)
    expect(result.answeredCount).toBe(1)
  })

  it('returns 100 when all answers are 1 (max optimization potential)', () => {
    const answers = { q1: 1, q2: 1, q3: 1 }
    const result = calculateQuickDiagnosisScore(answers, questions)
    // potential = 4+4+4 = 12, max = 12 → 100%
    expect(result.score).toBe(100)
  })

  it('returns 0 when all answers are 5 (fully mastered)', () => {
    const answers = { q1: 5, q2: 5, q3: 5 }
    const result = calculateQuickDiagnosisScore(answers, questions)
    // potential = 0+0+0 = 0, max = 12 → 0%
    expect(result.score).toBe(0)
  })
})

// ============================================================================
// calculateEroomGlobalScore
// ============================================================================

describe('calculateEroomGlobalScore', () => {
  it('returns 0 with empty answers', () => {
    const categories = [makeCategory({ id: '1' }), makeCategory({ id: '2', name: 'Cat 2' })]
    const result = calculateEroomGlobalScore({}, categories)
    expect(result.globalScore).toBe(0)
    expect(result.categoryScores).toHaveLength(2)
  })

  it('excludes quickDiagnosis category from global score', () => {
    const categories = [
      makeQuickDiagnosisCategory(),
      makeCategory({ id: '1', name: 'Standard' })
    ]
    const answers = {
      q1: 'improvement_potential' as const,
      q2: 'improvement_potential' as const,
      q3: 'improvement_potential' as const
    }
    const result = calculateEroomGlobalScore(answers, categories)
    // Only standard category counted (includeInScore: true)
    expect(result.categoryScores).toHaveLength(1)
    expect(result.globalScore).toBe(100) // all improvement_potential = max score
  })

  it('uses total earned / total max across standard categories', () => {
    const cat1 = makeCategory({ id: '1', name: 'Cat 1', questions: [
      { id: 'c1q1', criteria: 'C1Q1', impactLevel: 'Moderate', impactWeight: 1 }
    ]})
    const cat2 = makeCategory({ id: '2', name: 'Cat 2', questions: [
      { id: 'c2q1', criteria: 'C2Q1', impactLevel: 'Moderate', impactWeight: 1 }
    ]})
    const answers = {
      c1q1: 'improvement_potential' as const,  // earned 1, max 1
      c2q1: 'strength_confirmed' as const       // earned 0, max 1
    }
    const result = calculateEroomGlobalScore(answers, [cat1, cat2])
    // total earned = 1, total max = 2 → 50%
    expect(result.globalScore).toBe(50)
  })

  it('excludes easeOfChange category from global score', () => {
    const standard = makeCategory({ id: '1', name: 'Standard', questions: [
      { id: 's1', criteria: 'S1', impactLevel: 'Moderate', impactWeight: 1 }
    ]})
    const eoc = makeEaseOfChangeCategory()
    const answers = {
      s1: 'strength_confirmed' as const,      // earned 0, max 1
      q1: 'hard_to_change' as const,          // ease of change - excluded from global
      q2: 'hard_to_change' as const,
      q3: 'hard_to_change' as const
    }
    const result = calculateEroomGlobalScore(answers, [standard, eoc])
    // Global uses only standard category: 0/1 = 0%
    expect(result.globalScore).toBe(0)
    // But both categories are in categoryScores
    expect(result.categoryScores).toHaveLength(2)
    expect(result.categoryScores[1].score).toBeGreaterThan(0) // ease of change has a score
  })
})

// ============================================================================
// hasAdvancedAnswers
// ============================================================================

describe('hasAdvancedAnswers', () => {
  // Use distinct question IDs between quick (qd*) and advanced (adv*) categories
  // so the test does not accidentally rely on ID collisions.
  const quickCat: EroomCategory = {
    id: '0',
    name: 'Quick Diagnosis',
    icon: '🔍',
    description: 'preliminary',
    includeInScore: false,
    evaluationScaleType: 'quickDiagnosis',
    questions: [
      { id: 'qd1', criteria: 'QD1', impactLevel: 'Moderate', impactWeight: 1 },
      { id: 'qd2', criteria: 'QD2', impactLevel: 'Moderate', impactWeight: 1 }
    ]
  }
  const standardCat: EroomCategory = {
    id: '1',
    name: 'Standard',
    icon: '🔧',
    description: 'advanced',
    includeInScore: true,
    evaluationScaleType: 'standard',
    questions: [
      { id: 'adv1', criteria: 'ADV1', impactLevel: 'Moderate', impactWeight: 1 },
      { id: 'adv2', criteria: 'ADV2', impactLevel: 'Moderate', impactWeight: 1 }
    ]
  }
  const eoChangeCat: EroomCategory = {
    id: '6',
    name: 'Ease of Change',
    icon: '🔄',
    description: 'advanced',
    includeInScore: true,
    evaluationScaleType: 'easeOfChange',
    questions: [
      { id: 'eoc1', criteria: 'EOC1', impactLevel: 'Moderate', impactWeight: 1 }
    ]
  }

  it('returns false when no answers exist', () => {
    expect(hasAdvancedAnswers({}, [quickCat, standardCat])).toBe(false)
  })

  it('returns false when only quick diagnosis (category 0) has answers', () => {
    const answers = { qd1: 3, qd2: 4 }
    expect(hasAdvancedAnswers(answers, [quickCat, standardCat])).toBe(false)
  })

  it('returns true when an advanced category has at least one answer', () => {
    const answers = { qd1: 3, adv1: 'improvement_potential' as const }
    expect(hasAdvancedAnswers(answers, [quickCat, standardCat])).toBe(true)
  })

  it('treats to_evaluate as a present answer', () => {
    const answers = { adv1: 'to_evaluate' as const }
    expect(hasAdvancedAnswers(answers, [standardCat])).toBe(true)
  })

  it('ignores null/undefined answers', () => {
    // Simulates corrupted stored data, which the type would otherwise reject
    const answers = { adv1: null, adv2: undefined } as unknown as Parameters<typeof hasAdvancedAnswers>[0]
    expect(hasAdvancedAnswers(answers, [standardCat])).toBe(false)
  })

  it('returns true when ease of change category has an answer', () => {
    const answers = { eoc1: 'easy_to_change' as const }
    expect(hasAdvancedAnswers(answers, [quickCat, eoChangeCat])).toBe(true)
  })
})

// ============================================================================
// getScoreInterpretation
// ============================================================================

describe('getScoreInterpretation', () => {
  it('returns Mature for score <= 25', () => {
    expect(getScoreInterpretation(0).level).toBe('Mature')
    expect(getScoreInterpretation(25).level).toBe('Mature')
  })

  it('returns Moderate for score 26-50', () => {
    expect(getScoreInterpretation(26).level).toBe('Moderate')
    expect(getScoreInterpretation(50).level).toBe('Moderate')
  })

  it('returns Significant for score 51-75', () => {
    expect(getScoreInterpretation(51).level).toBe('Significant')
    expect(getScoreInterpretation(75).level).toBe('Significant')
  })

  it('returns High for score > 75', () => {
    expect(getScoreInterpretation(76).level).toBe('High')
    expect(getScoreInterpretation(100).level).toBe('High')
  })
})

// ============================================================================
// getEroomRanking
// ============================================================================

describe('getEroomRanking', () => {
  it('returns A for score <= 20', () => {
    expect(getEroomRanking(0)).toBe(ProjectRanking.A)
    expect(getEroomRanking(20)).toBe(ProjectRanking.A)
  })

  it('returns B for score 21-40', () => {
    expect(getEroomRanking(21)).toBe(ProjectRanking.B)
    expect(getEroomRanking(40)).toBe(ProjectRanking.B)
  })

  it('returns C for score 41-60', () => {
    expect(getEroomRanking(41)).toBe(ProjectRanking.C)
    expect(getEroomRanking(60)).toBe(ProjectRanking.C)
  })

  it('returns D for score 61-80', () => {
    expect(getEroomRanking(61)).toBe(ProjectRanking.D)
    expect(getEroomRanking(80)).toBe(ProjectRanking.D)
  })

  it('returns E for score > 80', () => {
    expect(getEroomRanking(81)).toBe(ProjectRanking.E)
    expect(getEroomRanking(100)).toBe(ProjectRanking.E)
  })
})

// ============================================================================
// validateEroomCompletion
// ============================================================================

describe('validateEroomCompletion', () => {
  it('reports all missing when no answers', () => {
    const categories = [makeCategory()]
    const result = validateEroomCompletion({}, categories)
    expect(result.isComplete).toBe(false)
    expect(result.answeredQuestions).toBe(0)
    expect(result.totalQuestions).toBe(3)
    expect(result.missingQuestions).toHaveLength(3)
  })

  it('reports complete when all answered', () => {
    const categories = [makeCategory()]
    const answers = {
      q1: 'strength_confirmed' as const,
      q2: 'improvement_potential' as const,
      q3: 'not_applicable' as const
    }
    const result = validateEroomCompletion(answers, categories)
    expect(result.isComplete).toBe(true)
    expect(result.answeredQuestions).toBe(3)
    expect(result.missingQuestions).toHaveLength(0)
  })

  it('does not count to_evaluate as answered', () => {
    const categories = [makeCategory()]
    const answers = {
      q1: 'strength_confirmed' as const,
      q2: 'to_evaluate' as const,
      q3: 'not_applicable' as const
    }
    const result = validateEroomCompletion(answers, categories)
    expect(result.isComplete).toBe(false)
    expect(result.answeredQuestions).toBe(2)
    expect(result.missingQuestions).toHaveLength(1)
    expect(result.missingQuestions[0].questionId).toBe('q2')
  })

  it('does not count evaluation_in_progress as answered', () => {
    const categories = [makeCategory()]
    const answers = {
      q1: 'evaluation_in_progress' as const,
      q2: 'strength_confirmed' as const,
      q3: 'strength_confirmed' as const
    }
    const result = validateEroomCompletion(answers, categories)
    expect(result.isComplete).toBe(false)
    expect(result.answeredQuestions).toBe(2)
  })
})
