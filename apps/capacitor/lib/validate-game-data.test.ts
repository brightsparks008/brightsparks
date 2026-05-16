/**
 * Unit Tests for Game Data Validation
 * Tests validation against the actual game-data.json file
 */

import { validateGameData } from './validate-game-data'
import gameData from '@/public/data/game-data.json'

describe('Game Data Validation - Actual JSON File', () => {
  test('validates the actual game-data.json file', () => {
    const result = validateGameData(gameData)
    
    if (!result.isValid) {
      console.error('Validation errors:', result.errors)
    }
    
    expect(result.isValid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  test('actual game-data.json has at least 5 objects', () => {
    expect(gameData.objects).toBeDefined()
    expect(gameData.objects.length).toBeGreaterThanOrEqual(5)
  })

  test('actual game-data.json has at least 3 grades', () => {
    expect(gameData.grades).toBeDefined()
    expect(gameData.grades.length).toBeGreaterThanOrEqual(3)
  })

  test('actual game-data.json has at least 1 persona', () => {
    expect(gameData.personas).toBeDefined()
    expect(gameData.personas.length).toBeGreaterThanOrEqual(1)
  })

  test('actual game-data.json has all mascot message categories', () => {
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
      expect(gameData.mascotMessages[category as keyof typeof gameData.mascotMessages]).toBeDefined()
      expect(Array.isArray(gameData.mascotMessages[category as keyof typeof gameData.mascotMessages])).toBe(true)
      expect(gameData.mascotMessages[category as keyof typeof gameData.mascotMessages].length).toBeGreaterThan(0)
    })
  })

  test('actual game-data.json has scenes for all game states', () => {
    expect(gameData.scenes).toBeDefined()
    expect(gameData.scenes.length).toBeGreaterThan(0)
    
    // Check that we have scenes for key game states
    const sceneStates = gameData.scenes.map(scene => scene.state)
    expect(sceneStates).toContain('level-map')
    expect(sceneStates).toContain('puzzle-select')
    expect(sceneStates).toContain('playing')
  })

  test('all objects have emoji, singular, and plural fields', () => {
    gameData.objects.forEach((obj, index) => {
      expect(obj.emoji).toBeDefined()
      expect(typeof obj.emoji).toBe('string')
      expect(obj.emoji.length).toBeGreaterThan(0)
      
      expect(obj.singular).toBeDefined()
      expect(typeof obj.singular).toBe('string')
      expect(obj.singular.length).toBeGreaterThan(0)
      
      expect(obj.plural).toBeDefined()
      expect(typeof obj.plural).toBe('string')
      expect(obj.plural.length).toBeGreaterThan(0)
    })
  })

  test('all grades have required fields with correct types', () => {
    gameData.grades.forEach((grade, index) => {
      expect(grade.id).toBeDefined()
      expect(typeof grade.id).toBe('string')
      
      expect(grade.label).toBeDefined()
      expect(typeof grade.label).toBe('string')
      
      expect(grade.icon).toBeDefined()
      expect(typeof grade.icon).toBe('string')
      
      expect(grade.color).toBeDefined()
      expect(typeof grade.color).toBe('string')
      
      expect(grade.bgColor).toBeDefined()
      expect(typeof grade.bgColor).toBe('string')
      
      expect(grade.description).toBeDefined()
      expect(typeof grade.description).toBe('string')
      
      expect(grade.maxNumber).toBeDefined()
      expect(typeof grade.maxNumber).toBe('number')
      expect(grade.maxNumber).toBeGreaterThan(0)
      
      expect(grade.topics).toBeDefined()
      expect(Array.isArray(grade.topics)).toBe(true)
      expect(grade.topics.length).toBeGreaterThan(0)
    })
  })

  test('all personas have required fields with correct types', () => {
    gameData.personas.forEach((persona, index) => {
      expect(persona.id).toBeDefined()
      expect(typeof persona.id).toBe('string')
      
      expect(persona.label).toBeDefined()
      expect(typeof persona.label).toBe('string')
      
      expect(persona.gradeRange).toBeDefined()
      expect(typeof persona.gradeRange).toBe('string')
      
      expect(persona.description).toBeDefined()
      expect(typeof persona.description).toBe('string')
      
      expect(persona.icon).toBeDefined()
      expect(typeof persona.icon).toBe('string')
      
      expect(persona.color).toBeDefined()
      expect(typeof persona.color).toBe('string')
      
      expect(persona.gradeIds).toBeDefined()
      expect(Array.isArray(persona.gradeIds)).toBe(true)
      expect(persona.gradeIds.length).toBeGreaterThan(0)
    })
  })

  test('all scenes have required fields with correct types', () => {
    gameData.scenes.forEach((scene, index) => {
      expect(scene.state).toBeDefined()
      expect(typeof scene.state).toBe('string')
      
      expect(scene.imagePath).toBeDefined()
      expect(typeof scene.imagePath).toBe('string')
      
      expect(scene.fallbackGradient).toBeDefined()
      expect(typeof scene.fallbackGradient).toBe('string')
    })
  })
})

describe('Game Data Validation - Invalid Data', () => {
  test('rejects data with missing objects array', () => {
    const invalidData = {
      grades: [],
      personas: [],
      mascotMessages: {},
      scenes: []
    }
    
    const result = validateGameData(invalidData)
    expect(result.isValid).toBe(false)
    expect(result.errors.some(err => err.includes('objects'))).toBe(true)
  })

  test('rejects data with too few objects', () => {
    const invalidData = {
      objects: [
        { emoji: 'ðŸŽ', singular: 'apple', plural: 'apples' },
        { emoji: 'ðŸŒŸ', singular: 'star', plural: 'stars' }
      ],
      grades: [],
      personas: [],
      mascotMessages: {},
      scenes: []
    }
    
    const result = validateGameData(invalidData)
    expect(result.isValid).toBe(false)
    expect(result.errors.some(err => err.includes('at least 5 objects'))).toBe(true)
  })

  test('rejects data with missing grades array', () => {
    const invalidData = {
      objects: Array(5).fill({ emoji: 'ðŸŽ', singular: 'apple', plural: 'apples' }),
      personas: [],
      mascotMessages: {},
      scenes: []
    }
    
    const result = validateGameData(invalidData)
    expect(result.isValid).toBe(false)
    expect(result.errors.some(err => err.includes('grades'))).toBe(true)
  })

  test('rejects data with invalid object structure', () => {
    const invalidData = {
      objects: [
        { emoji: 'ðŸŽ', singular: 'apple', plural: 'apples' },
        { emoji: 'ðŸŒŸ', singular: 'star', plural: 'stars' },
        { emoji: 'ðŸŸ', singular: 'fish', plural: 'fish' },
        { emoji: 'ðŸ¦‹', singular: 'butterfly', plural: 'butterflies' },
        { emoji: '', singular: 'banana', plural: 'bananas' } // Invalid: empty emoji
      ],
      grades: [],
      personas: [],
      mascotMessages: {},
      scenes: []
    }
    
    const result = validateGameData(invalidData)
    expect(result.isValid).toBe(false)
    expect(result.errors.some(err => err.includes('emoji'))).toBe(true)
  })

  test('rejects data with missing mascotMessages', () => {
    const invalidData = {
      objects: Array(5).fill({ emoji: 'ðŸŽ', singular: 'apple', plural: 'apples' }),
      grades: Array(3).fill({ 
        id: 'test', 
        label: 'Test', 
        icon: 'ðŸŒ±', 
        color: 'blue', 
        bgColor: 'bg-blue', 
        description: 'Test', 
        maxNumber: 5, 
        topics: ['counting'] 
      }),
      personas: [{ 
        id: 'test', 
        label: 'Test', 
        gradeRange: 'Test', 
        description: 'Test', 
        icon: 'T', 
        color: 'blue', 
        gradeIds: ['test'] 
      }],
      scenes: []
    }
    
    const result = validateGameData(invalidData)
    expect(result.isValid).toBe(false)
    expect(result.errors.some(err => err.includes('mascotMessages'))).toBe(true)
  })
})

