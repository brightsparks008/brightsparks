import type { GameState, SceneConfig, GameData } from '@/types/game-types'

/**
 * Get scene configuration for a specific game state
 * Returns the scene config with image path and fallback gradient
 */
export function getSceneConfig(
  data: GameData,
  state: GameState
): SceneConfig {
  if (!data.scenes || data.scenes.length === 0) {
    throw new Error('No scene configurations available')
  }
  
  const sceneConfig = data.scenes.find(scene => scene.state === state)
  
  if (!sceneConfig) {
    // Return a default fallback if scene not found
    return {
      state,
      imagePath: '',
      fallbackGradient: 'linear-gradient(180deg, #1dd3d3 0%, #14b8b8 100%)'
    }
  }
  
  return sceneConfig
}

/**
 * Validate that a scene image path is properly formatted
 * Returns true if the path appears valid, false otherwise
 */
export function validateSceneImage(path: string): boolean {
  if (!path || typeof path !== 'string') {
    return false
  }
  
  // Check if path starts with / (absolute path from public directory)
  if (!path.startsWith('/')) {
    return false
  }
  
  // Check if path has a valid image extension
  const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']
  const hasValidExtension = validExtensions.some(ext => 
    path.toLowerCase().endsWith(ext)
  )
  
  return hasValidExtension
}
