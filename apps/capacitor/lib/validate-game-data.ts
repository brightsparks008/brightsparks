import type { GameData, GameObject, Grade, Persona, MascotMessages, SceneConfig, TopicId, GameState } from '@/types/game-types'

/**
 * Validation result type
 */
export interface ValidationResult {
  isValid: boolean
  errors: string[]
}

/**
 * Validates a GameObject has all required fields with correct types
 */
function validateGameObject(obj: any, index: number): string[] {
  const errors: string[] = []
  
  if (typeof obj !== 'object' || obj === null) {
    errors.push(`objects[${index}]: must be an object`)
    return errors
  }
  
  if (typeof obj.emoji !== 'string' || obj.emoji.length === 0) {
    errors.push(`objects[${index}].emoji: must be a non-empty string`)
  }
  
  if (typeof obj.singular !== 'string' || obj.singular.length === 0) {
    errors.push(`objects[${index}].singular: must be a non-empty string`)
  }
  
  if (typeof obj.plural !== 'string' || obj.plural.length === 0) {
    errors.push(`objects[${index}].plural: must be a non-empty string`)
  }
  
  return errors
}

/**
 * Validates a Grade has all required fields with correct types
 */
function validateGrade(grade: any, index: number): string[] {
  const errors: string[] = []
  
  if (typeof grade !== 'object' || grade === null) {
    errors.push(`grades[${index}]: must be an object`)
    return errors
  }
  
  if (typeof grade.id !== 'string' || grade.id.length === 0) {
    errors.push(`grades[${index}].id: must be a non-empty string`)
  }
  
  if (typeof grade.label !== 'string' || grade.label.length === 0) {
    errors.push(`grades[${index}].label: must be a non-empty string`)
  }
  
  if (typeof grade.icon !== 'string' || grade.icon.length === 0) {
    errors.push(`grades[${index}].icon: must be a non-empty string`)
  }
  
  if (typeof grade.color !== 'string' || grade.color.length === 0) {
    errors.push(`grades[${index}].color: must be a non-empty string`)
  }
  
  if (typeof grade.bgColor !== 'string' || grade.bgColor.length === 0) {
    errors.push(`grades[${index}].bgColor: must be a non-empty string`)
  }
  
  if (typeof grade.description !== 'string' || grade.description.length === 0) {
    errors.push(`grades[${index}].description: must be a non-empty string`)
  }
  
  if (typeof grade.maxNumber !== 'number' || grade.maxNumber <= 0) {
    errors.push(`grades[${index}].maxNumber: must be a positive number`)
  }
  
  if (!Array.isArray(grade.topics) || grade.topics.length === 0) {
    errors.push(`grades[${index}].topics: must be a non-empty array`)
  } else {
    const validTopics: TopicId[] = [
      'counting',
      'addition',
      'subtraction',
      'which-has-more',
      'tap-the-number',
      'finish-the-pattern',
    ]
    grade.topics.forEach((topic: any, topicIndex: number) => {
      if (!validTopics.includes(topic)) {
        errors.push(`grades[${index}].topics[${topicIndex}]: must be one of ${validTopics.join(', ')}`)
      }
    })
  }
  
  return errors
}

/**
 * Validates a Persona has all required fields with correct types
 */
function validatePersona(persona: any, index: number): string[] {
  const errors: string[] = []
  
  if (typeof persona !== 'object' || persona === null) {
    errors.push(`personas[${index}]: must be an object`)
    return errors
  }
  
  if (typeof persona.id !== 'string' || persona.id.length === 0) {
    errors.push(`personas[${index}].id: must be a non-empty string`)
  }
  
  if (typeof persona.label !== 'string' || persona.label.length === 0) {
    errors.push(`personas[${index}].label: must be a non-empty string`)
  }
  
  if (typeof persona.gradeRange !== 'string' || persona.gradeRange.length === 0) {
    errors.push(`personas[${index}].gradeRange: must be a non-empty string`)
  }
  
  if (typeof persona.description !== 'string' || persona.description.length === 0) {
    errors.push(`personas[${index}].description: must be a non-empty string`)
  }
  
  if (typeof persona.icon !== 'string' || persona.icon.length === 0) {
    errors.push(`personas[${index}].icon: must be a non-empty string`)
  }
  
  if (typeof persona.color !== 'string' || persona.color.length === 0) {
    errors.push(`personas[${index}].color: must be a non-empty string`)
  }
  
  if (!Array.isArray(persona.gradeIds) || persona.gradeIds.length === 0) {
    errors.push(`personas[${index}].gradeIds: must be a non-empty array`)
  } else {
    persona.gradeIds.forEach((gradeId: any, gradeIdIndex: number) => {
      if (typeof gradeId !== 'string' || gradeId.length === 0) {
        errors.push(`personas[${index}].gradeIds[${gradeIdIndex}]: must be a non-empty string`)
      }
    })
  }
  
  return errors
}

/**
 * Validates MascotMessages has all required categories with string arrays
 */
function validateMascotMessages(messages: any): string[] {
  const errors: string[] = []
  
  if (typeof messages !== 'object' || messages === null) {
    errors.push('mascotMessages: must be an object')
    return errors
  }
  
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
    if (!Array.isArray(messages[category])) {
      errors.push(`mascotMessages.${category}: must be an array`)
    } else if (messages[category].length === 0) {
      errors.push(`mascotMessages.${category}: must contain at least one message`)
    } else {
      messages[category].forEach((msg: any, msgIndex: number) => {
        if (typeof msg !== 'string' || msg.length === 0) {
          errors.push(`mascotMessages.${category}[${msgIndex}]: must be a non-empty string`)
        }
      })
    }
  })
  
  return errors
}

/**
 * Validates a SceneConfig has all required fields with correct types
 */
function validateSceneConfig(scene: any, index: number): string[] {
  const errors: string[] = []
  
  if (typeof scene !== 'object' || scene === null) {
    errors.push(`scenes[${index}]: must be an object`)
    return errors
  }
  
  const validStates: GameState[] = [
    'persona-select',
    'level-map',
    'puzzle-select',
    'playing',
    'correct',
    'incorrect',
    'celebration'
  ]
  
  if (!validStates.includes(scene.state)) {
    errors.push(`scenes[${index}].state: must be one of ${validStates.join(', ')}`)
  }
  
  if (typeof scene.imagePath !== 'string' || scene.imagePath.length === 0) {
    errors.push(`scenes[${index}].imagePath: must be a non-empty string`)
  }
  
  if (typeof scene.fallbackGradient !== 'string' || scene.fallbackGradient.length === 0) {
    errors.push(`scenes[${index}].fallbackGradient: must be a non-empty string`)
  }
  
  return errors
}

/**
 * Validates the complete GameData structure
 * Returns validation result with isValid flag and array of error messages
 */
export function validateGameData(data: any): ValidationResult {
  const errors: string[] = []
  
  // Check if data is an object
  if (typeof data !== 'object' || data === null) {
    return {
      isValid: false,
      errors: ['Game data must be an object']
    }
  }
  
  // Validate objects array
  if (!Array.isArray(data.objects)) {
    errors.push('objects: must be an array')
  } else if (data.objects.length < 5) {
    errors.push('objects: must contain at least 5 objects')
  } else {
    data.objects.forEach((obj: any, index: number) => {
      errors.push(...validateGameObject(obj, index))
    })
  }
  
  // Validate grades array
  if (!Array.isArray(data.grades)) {
    errors.push('grades: must be an array')
  } else if (data.grades.length < 3) {
    errors.push('grades: must contain at least 3 grades')
  } else {
    data.grades.forEach((grade: any, index: number) => {
      errors.push(...validateGrade(grade, index))
    })
  }
  
  // Validate personas array
  if (!Array.isArray(data.personas)) {
    errors.push('personas: must be an array')
  } else if (data.personas.length < 1) {
    errors.push('personas: must contain at least 1 persona')
  } else {
    data.personas.forEach((persona: any, index: number) => {
      errors.push(...validatePersona(persona, index))
    })
  }
  
  // Validate mascotMessages
  if (!data.mascotMessages) {
    errors.push('mascotMessages: is required')
  } else {
    errors.push(...validateMascotMessages(data.mascotMessages))
  }
  
  // Validate scenes array
  if (!Array.isArray(data.scenes)) {
    errors.push('scenes: must be an array')
  } else if (data.scenes.length === 0) {
    errors.push('scenes: must contain at least 1 scene')
  } else {
    data.scenes.forEach((scene: any, index: number) => {
      errors.push(...validateSceneConfig(scene, index))
    })
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

