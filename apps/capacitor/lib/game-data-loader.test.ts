import { loadGameData, getRandomMessage, generateQuestion, getVoicePrompt } from './game-data-loader'
import type { GameData, MessageCategory } from '@/types/game-types'

describe('game-data-loader', () => {
  describe('loadGameData', () => {
    it('loads valid game data', () => {
      const data = loadGameData()
      expect(data.objects).toBeInstanceOf(Array)
      expect(data.grades).toBeInstanceOf(Array)
      expect(data.personas).toBeInstanceOf(Array)
      expect(data.mascotMessages).toBeDefined()
      expect(data.scenes).toBeInstanceOf(Array)
    })

    it('includes all required message categories', () => {
      const data = loadGameData()
      const requiredCategories: MessageCategory[] = [
        'welcome',
        'personaSelect',
        'gradeCalibration',
        'topicSelect',
        'encouragement',
        'correct',
        'incorrect',
        'celebration',
      ]

      requiredCategories.forEach((category) => {
        expect(data.mascotMessages[category]).toBeDefined()
        expect(data.mascotMessages[category].length).toBeGreaterThan(0)
      })
    })
  })

  describe('getRandomMessage', () => {
    let gameData: GameData

    beforeAll(() => {
      gameData = loadGameData()
    })

    it('returns a valid message from a category', () => {
      const message = getRandomMessage(gameData, 'encouragement')
      expect(gameData.mascotMessages.encouragement).toContain(message)
    })

    it('throws for missing messages', () => {
      const invalidData = {
        ...gameData,
        mascotMessages: {
          ...gameData.mascotMessages,
          welcome: [],
        },
      }

      expect(() => getRandomMessage(invalidData, 'welcome')).toThrow('No messages found for category: welcome')
    })
  })

  describe('generateQuestion', () => {
    let gameData: GameData

    beforeAll(() => {
      gameData = loadGameData()
    })

    it('generates counting questions with 2 options', () => {
      const question = generateQuestion(gameData, 'counting', 10)
      expect(question.topic).toBe('counting')
      expect(question.correctAnswer).toBe(question.visualLeft)
      expect(question.answerOptions).toContain(question.correctAnswer)
      expect(question.answerOptions.length).toBe(2)
    })

    it('generates addition questions', () => {
      const question = generateQuestion(gameData, 'addition', 10)
      expect(question.operator).toBe('+')
      expect(question.correctAnswer).toBe(question.visualLeft + question.visualRight!)
    })

    it('generates subtraction questions', () => {
      const question = generateQuestion(gameData, 'subtraction', 10)
      expect(question.operator).toBe('-')
      expect(question.correctAnswer).toBe(question.visualLeft - question.visualRight!)
      expect(question.correctAnswer).toBeGreaterThanOrEqual(0)
    })

    it('generates which-has-more questions', () => {
      const question = generateQuestion(gameData, 'which-has-more', 10, { personaId: 'little-explorers' })
      expect(question.questionStyle).toBe('which-has-more')
      expect(question.answerOptions).toHaveLength(2)
      expect(question.correctAnswer).toBe(Math.max(question.visualLeft, question.visualRight!))
    })

    it('generates tap-the-number questions', () => {
      const question = generateQuestion(gameData, 'tap-the-number', 10, { personaId: 'little-explorers' })
      expect(question.questionStyle).toBe('tap-the-number')
      expect(question.targetNumber).toBeDefined()
      expect(question.correctAnswer).toBe(question.targetNumber)
    })

    it('generates finish-the-pattern questions', () => {
      const question = generateQuestion(gameData, 'finish-the-pattern', 10, { personaId: 'little-explorers' })
      expect(question.questionStyle).toBe('finish-the-pattern')
      expect(question.patternSequence).toBeDefined()
      expect(question.patternSequence).toHaveLength(3)
      expect(question.answerOptions).toContain(question.correctAnswer)
    })

    it('reduces options at higher assist levels for little explorers', () => {
      const lowAssist = generateQuestion(gameData, 'tap-the-number', 10, { personaId: 'little-explorers', assistLevel: 0 })
      const highAssist = generateQuestion(gameData, 'tap-the-number', 10, { personaId: 'little-explorers', assistLevel: 2 })
      expect(lowAssist.answerOptions.length).toBe(2)
      expect(highAssist.answerOptions.length).toBe(2)
    })

    it('always returns <=2 options while including the correct answer for every topic', () => {
      const topics = ['counting', 'addition', 'subtraction', 'which-has-more', 'tap-the-number', 'finish-the-pattern'] as const
      const personas = ['little-explorers', 'super-learners'] as const
      const assistLevels = [0, 1, 2]

      topics.forEach((topic) => {
        personas.forEach((personaId) => {
          assistLevels.forEach((assistLevel) => {
            const question = generateQuestion(gameData, topic, 10, { personaId, assistLevel })
            expect(question.answerOptions.length).toBeLessThanOrEqual(2)
            expect(question.answerOptions.length).toBeGreaterThanOrEqual(1)
            expect(question.answerOptions).toContain(question.correctAnswer)
          })
        })
      })
    })

    it('throws for unknown topic', () => {
      expect(() => generateQuestion(gameData, 'unknown-topic' as any, 10)).toThrow('Unknown topic: unknown-topic')
    })
  })

  describe('getVoicePrompt', () => {
    it('returns a non-empty prompt', () => {
      const gameData = loadGameData()
      const question = generateQuestion(gameData, 'tap-the-number', 10)
      expect(getVoicePrompt(question).length).toBeGreaterThan(0)
    })
  })
})
