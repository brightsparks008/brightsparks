/**
 * Property-Based Tests for Game Data Validation
 * Feature: ui-design-data-refactor
 */

import * as fc from 'fast-check'
import { validateGameData } from './validate-game-data'
import type { GameData, GameObject, Grade, Persona, MascotMessages, SceneConfig, TopicId, GameState } from '@/types/game-types'

// ============================================================================
// Fast-check Generators for Game Data Structures
// ============================================================================

/**
 * Generator for valid GameObject
 */
const gameObjectArbitrary = (): fc.Arbitrary<GameObject> =>
  fc.record({
    emoji: fc.string({ minLength: 1, maxLength: 4 }),
    singular: fc.string({ minLength: 1, maxLength: 20 }),
    plural: fc.string({ minLength: 1, maxLength: 20 })
  })

/**
 * Generator for valid TopicId
 */
const topicIdArbitrary = (): fc.Arbitrary<TopicId> =>
  fc.constantFrom('counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern')

/**
 * Generator for valid Grade
 */
const gradeArbitrary = (): fc.Arbitrary<Grade> =>
  fc.record({
    id: fc.string({ minLength: 1, maxLength: 20 }),
    label: fc.string({ minLength: 1, maxLength: 30 }),
    icon: fc.string({ minLength: 1, maxLength: 4 }),
    color: fc.string({ minLength: 1, maxLength: 50 }),
    bgColor: fc.string({ minLength: 1, maxLength: 50 }),
    description: fc.string({ minLength: 1, maxLength: 100 }),
    maxNumber: fc.integer({ min: 1, max: 100 }),
    topics: fc.array(topicIdArbitrary(), { minLength: 1, maxLength: 3 }) as fc.Arbitrary<readonly TopicId[]>
  })

/**
 * Generator for valid Persona
 */
const personaArbitrary = (): fc.Arbitrary<Persona> =>
  fc.record({
    id: fc.string({ minLength: 1, maxLength: 20 }),
    label: fc.string({ minLength: 1, maxLength: 30 }),
    gradeRange: fc.string({ minLength: 1, maxLength: 50 }),
    description: fc.string({ minLength: 1, maxLength: 100 }),
    icon: fc.string({ minLength: 1, maxLength: 4 }),
    color: fc.string({ minLength: 1, maxLength: 50 }),
    gradeIds: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 8 }) as fc.Arbitrary<readonly string[]>
  })

/**
 * Generator for valid MascotMessages
 */
const mascotMessagesArbitrary = (): fc.Arbitrary<MascotMessages> =>
  fc.record({
    welcome: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    personaSelect: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    gradeCalibration: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    topicSelect: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    encouragement: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    correct: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    incorrect: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 }),
    celebration: fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 1, maxLength: 10 })
  })

/**
 * Generator for valid GameState
 */
const gameStateArbitrary = (): fc.Arbitrary<GameState> =>
  fc.constantFrom(
    'persona-select',
    'level-map',
    'puzzle-select',
    'playing',
    'correct',
    'incorrect',
    'celebration'
  )

/**
 * Generator for valid SceneConfig
 */
const sceneConfigArbitrary = (): fc.Arbitrary<SceneConfig> =>
  fc.record({
    state: gameStateArbitrary(),
    imagePath: fc.string({ minLength: 1, maxLength: 100 }),
    fallbackGradient: fc.string({ minLength: 1, maxLength: 100 })
  })

/**
 * Generator for valid GameData
 */
const gameDataArbitrary = (): fc.Arbitrary<GameData> =>
  fc.record({
    objects: fc.array(gameObjectArbitrary(), { minLength: 5, maxLength: 20 }),
    grades: fc.array(gradeArbitrary(), { minLength: 3, maxLength: 10 }),
    personas: fc.array(personaArbitrary(), { minLength: 1, maxLength: 5 }),
    mascotMessages: mascotMessagesArbitrary(),
    scenes: fc.array(sceneConfigArbitrary(), { minLength: 1, maxLength: 15 })
  })

// ============================================================================
// Property Tests
// ============================================================================

describe('Property 1: JSON Schema Validation', () => {
  /**
   * Feature: ui-design-data-refactor, Property 1: JSON Schema Validation
   * 
   * For any valid game data JSON file, the data loader should successfully 
   * parse and validate that all required fields exist with correct types:
   * - objects array with emoji/singular/plural
   * - grades array with id/label/icon/color/bgColor/description/maxNumber/topics
   * - personas array with id/label/gradeRange/description/icon/color/gradeIds
   * - mascotMessages object with all message categories
   * - scenes array with state/imagePath/fallbackGradient
   * 
   * Validates: Requirements 1.2, 1.3, 1.4, 1.5
   */
  test('validates all required fields exist with correct types for any valid game data', () => {
    fc.assert(
      fc.property(gameDataArbitrary(), (gameData) => {
        const result = validateGameData(gameData)
        
        // The validation should pass for any valid game data structure
        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
        
        return result.isValid === true
      }),
      { numRuns: 100 }
    )
  })

  test('validates objects array has required fields', () => {
    fc.assert(
      fc.property(gameDataArbitrary(), (gameData) => {
        const result = validateGameData(gameData)
        
        if (result.isValid) {
          // Check that objects array exists and has minimum length
          expect(gameData.objects).toBeDefined()
          expect(gameData.objects.length).toBeGreaterThanOrEqual(5)
          
          // Check each object has required fields
          gameData.objects.forEach(obj => {
            expect(typeof obj.emoji).toBe('string')
            expect(obj.emoji.length).toBeGreaterThan(0)
            expect(typeof obj.singular).toBe('string')
            expect(obj.singular.length).toBeGreaterThan(0)
            expect(typeof obj.plural).toBe('string')
            expect(obj.plural.length).toBeGreaterThan(0)
          })
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  test('validates grades array has required fields', () => {
    fc.assert(
      fc.property(gameDataArbitrary(), (gameData) => {
        const result = validateGameData(gameData)
        
        if (result.isValid) {
          // Check that grades array exists and has minimum length
          expect(gameData.grades).toBeDefined()
          expect(gameData.grades.length).toBeGreaterThanOrEqual(3)
          
          // Check each grade has required fields
          gameData.grades.forEach(grade => {
            expect(typeof grade.id).toBe('string')
            expect(grade.id.length).toBeGreaterThan(0)
            expect(typeof grade.label).toBe('string')
            expect(grade.label.length).toBeGreaterThan(0)
            expect(typeof grade.icon).toBe('string')
            expect(grade.icon.length).toBeGreaterThan(0)
            expect(typeof grade.color).toBe('string')
            expect(grade.color.length).toBeGreaterThan(0)
            expect(typeof grade.bgColor).toBe('string')
            expect(grade.bgColor.length).toBeGreaterThan(0)
            expect(typeof grade.description).toBe('string')
            expect(grade.description.length).toBeGreaterThan(0)
            expect(typeof grade.maxNumber).toBe('number')
            expect(grade.maxNumber).toBeGreaterThan(0)
            expect(Array.isArray(grade.topics)).toBe(true)
            expect(grade.topics.length).toBeGreaterThan(0)
          })
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  test('validates personas array has required fields', () => {
    fc.assert(
      fc.property(gameDataArbitrary(), (gameData) => {
        const result = validateGameData(gameData)
        
        if (result.isValid) {
          // Check that personas array exists and has minimum length
          expect(gameData.personas).toBeDefined()
          expect(gameData.personas.length).toBeGreaterThanOrEqual(1)
          
          // Check each persona has required fields
          gameData.personas.forEach(persona => {
            expect(typeof persona.id).toBe('string')
            expect(persona.id.length).toBeGreaterThan(0)
            expect(typeof persona.label).toBe('string')
            expect(persona.label.length).toBeGreaterThan(0)
            expect(typeof persona.gradeRange).toBe('string')
            expect(persona.gradeRange.length).toBeGreaterThan(0)
            expect(typeof persona.description).toBe('string')
            expect(persona.description.length).toBeGreaterThan(0)
            expect(typeof persona.icon).toBe('string')
            expect(persona.icon.length).toBeGreaterThan(0)
            expect(typeof persona.color).toBe('string')
            expect(persona.color.length).toBeGreaterThan(0)
            expect(Array.isArray(persona.gradeIds)).toBe(true)
            expect(persona.gradeIds.length).toBeGreaterThan(0)
          })
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  test('validates mascotMessages has all required categories', () => {
    fc.assert(
      fc.property(gameDataArbitrary(), (gameData) => {
        const result = validateGameData(gameData)
        
        if (result.isValid) {
          const messages = gameData.mascotMessages
          expect(messages).toBeDefined()
          
          // Check all required categories exist
          const requiredCategories = [
            'welcome',
            'personaSelect',
            'gradeCalibration',
            'topicSelect',
            'encouragement',
            'correct',
            'incorrect',
            'celebration'
          ]
          
          requiredCategories.forEach(category => {
            expect(Array.isArray(messages[category as keyof MascotMessages])).toBe(true)
            expect(messages[category as keyof MascotMessages].length).toBeGreaterThan(0)
            
            // Check each message is a non-empty string
            messages[category as keyof MascotMessages].forEach(msg => {
              expect(typeof msg).toBe('string')
              expect(msg.length).toBeGreaterThan(0)
            })
          })
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })

  test('validates scenes array has required fields', () => {
    fc.assert(
      fc.property(gameDataArbitrary(), (gameData) => {
        const result = validateGameData(gameData)
        
        if (result.isValid) {
          // Check that scenes array exists and has minimum length
          expect(gameData.scenes).toBeDefined()
          expect(gameData.scenes.length).toBeGreaterThan(0)
          
          // Check each scene has required fields
          gameData.scenes.forEach(scene => {
            expect(typeof scene.state).toBe('string')
            expect(scene.state.length).toBeGreaterThan(0)
            expect(typeof scene.imagePath).toBe('string')
            expect(scene.imagePath.length).toBeGreaterThan(0)
            expect(typeof scene.fallbackGradient).toBe('string')
            expect(scene.fallbackGradient.length).toBeGreaterThan(0)
          })
        }
        
        return true
      }),
      { numRuns: 100 }
    )
  })
})

