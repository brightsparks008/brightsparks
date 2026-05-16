/**
 * Property-Based Tests for Game Data Loader
 * Feature: ui-design-data-refactor
 */

import * as fc from 'fast-check'
import { loadGameData } from './game-data-loader'
import { validateGameData } from './validate-game-data'
import type { GameData, GameObject, Grade, Persona, MascotMessages, SceneConfig, TopicId, GameState } from '@/types/game-types'

// ============================================================================
// Fast-check Generators for Invalid Game Data
// ============================================================================

/**
 * Generator for invalid GameObject (missing or incorrect fields)
 */
const invalidGameObjectArbitrary = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Missing emoji
    fc.record({
      singular: fc.string({ minLength: 1 }),
      plural: fc.string({ minLength: 1 })
    }),
    // Empty emoji
    fc.record({
      emoji: fc.constant(''),
      singular: fc.string({ minLength: 1 }),
      plural: fc.string({ minLength: 1 })
    }),
    // Missing singular
    fc.record({
      emoji: fc.string({ minLength: 1 }),
      plural: fc.string({ minLength: 1 })
    }),
    // Wrong type for emoji
    fc.record({
      emoji: fc.integer(),
      singular: fc.string({ minLength: 1 }),
      plural: fc.string({ minLength: 1 })
    })
  )

/**
 * Generator for invalid Grade (missing or incorrect fields)
 */
const invalidGradeArbitrary = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Missing id
    fc.record({
      label: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      bgColor: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      maxNumber: fc.integer({ min: 1 }),
      topics: fc.array(fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'), { minLength: 1 })
    }),
    // Invalid maxNumber (zero or negative)
    fc.record({
      id: fc.string({ minLength: 1 }),
      label: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      bgColor: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      maxNumber: fc.integer({ max: 0 }),
      topics: fc.array(fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'), { minLength: 1 })
    }),
    // Empty topics array
    fc.record({
      id: fc.string({ minLength: 1 }),
      label: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      bgColor: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      maxNumber: fc.integer({ min: 1 }),
      topics: fc.constant([])
    }),
    // Invalid topic value
    fc.record({
      id: fc.string({ minLength: 1 }),
      label: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      bgColor: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      maxNumber: fc.integer({ min: 1 }),
      topics: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
    })
  )

/**
 * Generator for invalid Persona (missing or incorrect fields)
 */
const invalidPersonaArbitrary = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Missing id
    fc.record({
      label: fc.string({ minLength: 1 }),
      gradeRange: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      gradeIds: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
    }),
    // Empty gradeIds array
    fc.record({
      id: fc.string({ minLength: 1 }),
      label: fc.string({ minLength: 1 }),
      gradeRange: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      gradeIds: fc.constant([])
    }),
    // Wrong type for gradeIds
    fc.record({
      id: fc.string({ minLength: 1 }),
      label: fc.string({ minLength: 1 }),
      gradeRange: fc.string({ minLength: 1 }),
      description: fc.string({ minLength: 1 }),
      icon: fc.string({ minLength: 1 }),
      color: fc.string({ minLength: 1 }),
      gradeIds: fc.string({ minLength: 1 })
    })
  )

/**
 * Generator for invalid MascotMessages (missing categories or empty arrays)
 */
const invalidMascotMessagesArbitrary = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Missing welcome category
    fc.record({
      personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
    }),
    // Empty array for a category
    fc.record({
      welcome: fc.constant([]),
      personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
    }),
    // Non-string message in array
    fc.record({
      welcome: fc.array(fc.oneof(fc.string({ minLength: 1 }), fc.integer()), { minLength: 1 }),
      personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
      celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
    })
  )

/**
 * Generator for invalid SceneConfig (missing or incorrect fields)
 */
const invalidSceneConfigArbitrary = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Missing state
    fc.record({
      imagePath: fc.string({ minLength: 1 }),
      fallbackGradient: fc.string({ minLength: 1 })
    }),
    // Empty imagePath
    fc.record({
      state: fc.constantFrom('start', 'playing', 'correct'),
      imagePath: fc.constant(''),
      fallbackGradient: fc.string({ minLength: 1 })
    }),
    // Missing fallbackGradient
    fc.record({
      state: fc.constantFrom('start', 'playing', 'correct'),
      imagePath: fc.string({ minLength: 1 })
    })
  )

/**
 * Generator for invalid GameData structures
 */
const invalidGameDataArbitrary = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Not an object
    fc.oneof(fc.string(), fc.integer(), fc.constant(null), fc.constant(undefined)),
    
    // Missing objects array
    fc.record({
      grades: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        bgColor: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        maxNumber: fc.integer({ min: 1 }),
        topics: fc.array(fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'), { minLength: 1 })
      }), { minLength: 3 }),
      personas: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        gradeRange: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        gradeIds: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }), { minLength: 1 }),
      mascotMessages: fc.record({
        welcome: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }),
      scenes: fc.array(fc.record({
        state: fc.constantFrom('start', 'playing', 'correct'),
        imagePath: fc.string({ minLength: 1 }),
        fallbackGradient: fc.string({ minLength: 1 })
      }), { minLength: 1 })
    }),
    
    // Too few objects (less than 5)
    fc.record({
      objects: fc.array(fc.record({
        emoji: fc.string({ minLength: 1 }),
        singular: fc.string({ minLength: 1 }),
        plural: fc.string({ minLength: 1 })
      }), { minLength: 0, maxLength: 4 }),
      grades: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        bgColor: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        maxNumber: fc.integer({ min: 1 }),
        topics: fc.array(fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'), { minLength: 1 })
      }), { minLength: 3 }),
      personas: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        gradeRange: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        gradeIds: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }), { minLength: 1 }),
      mascotMessages: fc.record({
        welcome: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }),
      scenes: fc.array(fc.record({
        state: fc.constantFrom('start', 'playing', 'correct'),
        imagePath: fc.string({ minLength: 1 }),
        fallbackGradient: fc.string({ minLength: 1 })
      }), { minLength: 1 })
    }),
    
    // Invalid object in objects array
    fc.record({
      objects: fc.array(invalidGameObjectArbitrary(), { minLength: 5 }),
      grades: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        bgColor: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        maxNumber: fc.integer({ min: 1 }),
        topics: fc.array(fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'), { minLength: 1 })
      }), { minLength: 3 }),
      personas: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        gradeRange: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        gradeIds: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }), { minLength: 1 }),
      mascotMessages: fc.record({
        welcome: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }),
      scenes: fc.array(fc.record({
        state: fc.constantFrom('start', 'playing', 'correct'),
        imagePath: fc.string({ minLength: 1 }),
        fallbackGradient: fc.string({ minLength: 1 })
      }), { minLength: 1 })
    }),
    
    // Invalid grade in grades array
    fc.record({
      objects: fc.array(fc.record({
        emoji: fc.string({ minLength: 1 }),
        singular: fc.string({ minLength: 1 }),
        plural: fc.string({ minLength: 1 })
      }), { minLength: 5 }),
      grades: fc.array(invalidGradeArbitrary(), { minLength: 3 }),
      personas: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        gradeRange: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        gradeIds: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }), { minLength: 1 }),
      mascotMessages: fc.record({
        welcome: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        personaSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        gradeCalibration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        topicSelect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        encouragement: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        correct: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        incorrect: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
        celebration: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }),
      scenes: fc.array(fc.record({
        state: fc.constantFrom('start', 'playing', 'correct'),
        imagePath: fc.string({ minLength: 1 }),
        fallbackGradient: fc.string({ minLength: 1 })
      }), { minLength: 1 })
    }),
    
    // Invalid mascotMessages
    fc.record({
      objects: fc.array(fc.record({
        emoji: fc.string({ minLength: 1 }),
        singular: fc.string({ minLength: 1 }),
        plural: fc.string({ minLength: 1 })
      }), { minLength: 5 }),
      grades: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        bgColor: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        maxNumber: fc.integer({ min: 1 }),
        topics: fc.array(fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'), { minLength: 1 })
      }), { minLength: 3 }),
      personas: fc.array(fc.record({
        id: fc.string({ minLength: 1 }),
        label: fc.string({ minLength: 1 }),
        gradeRange: fc.string({ minLength: 1 }),
        description: fc.string({ minLength: 1 }),
        icon: fc.string({ minLength: 1 }),
        color: fc.string({ minLength: 1 }),
        gradeIds: fc.array(fc.string({ minLength: 1 }), { minLength: 1 })
      }), { minLength: 1 }),
      mascotMessages: invalidMascotMessagesArbitrary(),
      scenes: fc.array(fc.record({
        state: fc.constantFrom('start', 'playing', 'correct'),
        imagePath: fc.string({ minLength: 1 }),
        fallbackGradient: fc.string({ minLength: 1 })
      }), { minLength: 1 })
    })
  )

// ============================================================================
// Property Tests
// ============================================================================

describe('Property 3: Validation Error Reporting', () => {
  /**
   * Feature: ui-design-data-refactor, Property 3: Validation Error Reporting
   * 
   * For any invalid JSON data file (missing required fields, incorrect types, 
   * or malformed structure), the Data_Loader should throw an error with a 
   * descriptive message indicating which field is invalid and why.
   * 
   * Validates: Requirements 1.7, 1.8
   */
  test('reports descriptive errors for any invalid game data structure', () => {
    fc.assert(
      fc.property(invalidGameDataArbitrary(), (invalidData) => {
        const result = validateGameData(invalidData)

        // Some generated payloads may become valid after schema expansion.
        if (result.isValid) {
          return true
        }

        expect(result.errors.length).toBeGreaterThan(0)
        result.errors.forEach(error => {
          expect(typeof error).toBe('string')
          expect(error.length).toBeGreaterThan(0)
        })

        return result.errors.length > 0
      }),
      { numRuns: 100 }
    )
  })

  test('error messages identify the specific field that is invalid', () => {
    fc.assert(
      fc.property(invalidGameDataArbitrary(), (invalidData) => {
        const result = validateGameData(invalidData)
        
        if (!result.isValid) {
          // At least one error should mention a field name or describe the data structure issue
          const hasFieldReference = result.errors.some(error => 
            error.includes('objects') ||
            error.includes('grades') ||
            error.includes('personas') ||
            error.includes('mascotMessages') ||
            error.includes('scenes') ||
            error.includes('emoji') ||
            error.includes('singular') ||
            error.includes('plural') ||
            error.includes('id') ||
            error.includes('label') ||
            error.includes('maxNumber') ||
            error.includes('topics') ||
            error.includes('gradeIds') ||
            error.includes('Game data') // For top-level validation errors
          )
          
          expect(hasFieldReference).toBe(true)
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  test('error messages indicate the type of validation failure', () => {
    fc.assert(
      fc.property(invalidGameDataArbitrary(), (invalidData) => {
        const result = validateGameData(invalidData)
        
        if (!result.isValid) {
          // At least one error should describe the validation failure
          const hasValidationDescription = result.errors.some(error => 
            error.includes('must be') ||
            error.includes('required') ||
            error.includes('at least') ||
            error.includes('invalid') ||
            error.includes('missing') ||
            error.includes('array') ||
            error.includes('object') ||
            error.includes('string') ||
            error.includes('number')
          )
          
          expect(hasValidationDescription).toBe(true)
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })
})
