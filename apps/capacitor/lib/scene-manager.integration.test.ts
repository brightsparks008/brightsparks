import { getSceneConfig, validateSceneImage } from './scene-manager'
import { loadGameData } from './game-data-loader'
import type { GameState } from '@/types/game-types'

describe('scene-manager integration', () => {
  let gameData: ReturnType<typeof loadGameData>

  beforeAll(() => {
    gameData = loadGameData()
  })

  describe('getSceneConfig with real game data', () => {
    const gameStates: GameState[] = [
      'level-map',
      'puzzle-select',
      'playing',
      'correct',
      'incorrect',
      'celebration'
    ]

    gameStates.forEach(state => {
      it(`should return scene config for ${state} state`, () => {
        const config = getSceneConfig(gameData, state)
        
        expect(config).toBeDefined()
        expect(config.state).toBe(state)
        expect(config.fallbackGradient).toBeDefined()
        expect(typeof config.fallbackGradient).toBe('string')
        expect(config.fallbackGradient).toContain('gradient')
      })
    })

    it('should return valid image paths for all scenes', () => {
      gameStates.forEach(state => {
        const config = getSceneConfig(gameData, state)
        
        // Image path should either be empty (fallback) or valid
        if (config.imagePath) {
          expect(config.imagePath).toMatch(/^\//)
        }
      })
    })
  })

  describe('validateSceneImage with real scene paths', () => {
    it('should validate all scene image paths from game data', () => {
      gameData.scenes.forEach(scene => {
        if (scene.imagePath) {
          const isValid = validateSceneImage(scene.imagePath)
          // Should be valid if path is not empty
          expect(isValid).toBe(true)
        }
      })
    })
  })
})
