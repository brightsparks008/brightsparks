import { getSceneConfig, validateSceneImage } from './scene-manager'
import type { GameData, GameState } from '@/types/game-types'

describe('scene-manager', () => {
  const mockGameData: GameData = {
    objects: [],
    grades: [],
    personas: [],
    mascotMessages: {
      welcome: [],
      personaSelect: [],
      gradeCalibration: [],
      topicSelect: [],
      encouragement: [],
      correct: [],
      incorrect: [],
      celebration: []
    },
    scenes: [
      {
        state: 'level-map',
        imagePath: '/images/scenes/grade-select.jpg',
        fallbackGradient: 'linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)'
      },
      {
        state: 'playing',
        imagePath: '/images/scenes/playing.jpg',
        fallbackGradient: 'linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)'
      },
      {
        state: 'correct',
        imagePath: '/images/scenes/correct.jpg',
        fallbackGradient: 'linear-gradient(180deg, #10b981 0%, #059669 100%)'
      }
    ]
  }

  describe('getSceneConfig', () => {
    it('should return correct scene config for level-map state', () => {
      const config = getSceneConfig(mockGameData, 'level-map')
      
      expect(config.state).toBe('level-map')
      expect(config.imagePath).toBe('/images/scenes/grade-select.jpg')
      expect(config.fallbackGradient).toBe('linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)')
    })

    it('should return correct scene config for playing state', () => {
      const config = getSceneConfig(mockGameData, 'playing')
      
      expect(config.state).toBe('playing')
      expect(config.imagePath).toBe('/images/scenes/playing.jpg')
      expect(config.fallbackGradient).toBe('linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)')
    })

    it('should return correct scene config for correct state', () => {
      const config = getSceneConfig(mockGameData, 'correct')
      
      expect(config.state).toBe('correct')
      expect(config.imagePath).toBe('/images/scenes/correct.jpg')
      expect(config.fallbackGradient).toBe('linear-gradient(180deg, #10b981 0%, #059669 100%)')
    })

    it('should return default fallback for unknown game state', () => {
      const unknownData: GameData = {
        ...mockGameData,
        scenes: [mockGameData.scenes[0]] // Only has 'level-map' scene
      }
      const config = getSceneConfig(unknownData, 'celebration' as GameState)
      
      expect(config.state).toBe('celebration')
      expect(config.imagePath).toBe('')
      expect(config.fallbackGradient).toBe('linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)')
    })

    it('should throw error when scenes array is empty', () => {
      const emptyData: GameData = {
        ...mockGameData,
        scenes: []
      }
      
      expect(() => getSceneConfig(emptyData, 'level-map')).toThrow('No scene configurations available')
    })
  })

  describe('validateSceneImage', () => {
    it('should return true for valid image paths', () => {
      expect(validateSceneImage('/images/scenes/ocean-world.jpg')).toBe(true)
      expect(validateSceneImage('/images/scenes/playing.png')).toBe(true)
      expect(validateSceneImage('/images/scenes/correct.webp')).toBe(true)
      expect(validateSceneImage('/images/scenes/celebration.jpeg')).toBe(true)
      expect(validateSceneImage('/images/scenes/icon.svg')).toBe(true)
    })

    it('should return false for paths without leading slash', () => {
      expect(validateSceneImage('images/scenes/ocean-world.jpg')).toBe(false)
      expect(validateSceneImage('ocean-world.jpg')).toBe(false)
    })

    it('should return false for paths without valid image extension', () => {
      expect(validateSceneImage('/images/scenes/ocean-world.txt')).toBe(false)
      expect(validateSceneImage('/images/scenes/ocean-world')).toBe(false)
      expect(validateSceneImage('/images/scenes/ocean-world.mp4')).toBe(false)
    })

    it('should return false for empty or invalid paths', () => {
      expect(validateSceneImage('')).toBe(false)
      expect(validateSceneImage(null as any)).toBe(false)
      expect(validateSceneImage(undefined as any)).toBe(false)
    })

    it('should handle case-insensitive extensions', () => {
      expect(validateSceneImage('/images/scenes/ocean-world.JPG')).toBe(true)
      expect(validateSceneImage('/images/scenes/ocean-world.PNG')).toBe(true)
      expect(validateSceneImage('/images/scenes/ocean-world.WEBP')).toBe(true)
    })
  })
})

