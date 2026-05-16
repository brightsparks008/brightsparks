import type { GameData, MessageCategory, TopicId, Question } from '@/types/game-types'
import { validateGameData } from '@/lib/validate-game-data'
import gameDataJson from '@/public/data/game-data.json'

/**
 * Load and validate game data from JSON
 * Throws descriptive errors if data is missing or invalid
 */
export function loadGameData(): GameData {
  const validationResult = validateGameData(gameDataJson)

  if (!validationResult.isValid) {
    const errorMessage = validationResult.errors.join('\n')
    throw new Error(`Game data validation failed:\n${errorMessage}`)
  }

  return gameDataJson as GameData
}

/**
 * Get a random message from a specific category
 */
export function getRandomMessage(data: GameData, category: MessageCategory): string {
  const messages = data.mascotMessages[category]

  if (!messages || messages.length === 0) {
    throw new Error(`No messages found for category: ${category}`)
  }

  const randomIndex = Math.floor(Math.random() * messages.length)
  return messages[randomIndex]
}

interface GenerateQuestionOptions {
  personaId?: string
  assistLevel?: number
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function uniqueNumbers(values: number[]): number[] {
  return Array.from(new Set(values))
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function buildAnswerOptions(correctAnswer: number, maxNumber: number, optionCount: number, minValue = 0): number[] {
  const desiredCount = clamp(optionCount, 2, 2)
  const candidates: number[] = [
    correctAnswer,
    clamp(correctAnswer + 1, minValue, maxNumber),
    clamp(correctAnswer - 1, minValue, maxNumber),
    clamp(correctAnswer + 2, minValue, maxNumber),
    clamp(correctAnswer - 2, minValue, maxNumber),
    clamp(correctAnswer + 3, minValue, maxNumber),
  ]

  let options = uniqueNumbers(candidates).filter((value) => value >= minValue && value <= maxNumber)

  while (options.length < desiredCount) {
    const fallback = getRandomInt(minValue, maxNumber)
    if (!options.includes(fallback)) {
      options.push(fallback)
    }
  }

  options = options.slice(0, desiredCount)
  const shuffled = [...options].sort(() => Math.random() - 0.5)
  if (!shuffled.includes(correctAnswer)) {
    shuffled[0] = correctAnswer
  }
  return shuffled
}

function getOptionCountForPersona(topic: TopicId, personaId?: string, assistLevel = 0): number {
  if (topic === 'which-has-more') return 2
  if (personaId !== 'little-explorers') return 2
  if (assistLevel >= 1) return 2
  return 2
}

export function getVoicePrompt(question: Question): string {
  switch (question.topic) {
    case 'counting':
      return `Count and tap ${question.correctAnswer}.`
    case 'addition':
      return 'How many together? Tap the answer.'
    case 'subtraction':
      return 'How many left? Tap the answer.'
    case 'which-has-more':
      return 'Tap the bigger number.'
    case 'tap-the-number':
      return `Tap number ${question.targetNumber ?? question.correctAnswer}.`
    case 'finish-the-pattern':
      return 'What comes next? Tap the next number.'
    default:
      return 'Tap the correct answer.'
  }
}

/**
 * Generate a question based on topic and difficulty
 */
export function generateQuestion(
  data: GameData,
  topic: TopicId,
  maxNumber: number,
  options: GenerateQuestionOptions = {}
): Question {
  if (!data.objects || data.objects.length === 0) {
    throw new Error('No game objects available for question generation')
  }

  const objectType = data.objects[Math.floor(Math.random() * data.objects.length)]
  const assistLevel = options.assistLevel ?? 0
  const optionCount = getOptionCountForPersona(topic, options.personaId, assistLevel)

  let visualLeft: number
  let visualRight: number | undefined
  let operator: string | undefined
  let correctAnswer: number
  let answerOptions: number[] = []
  let promptText = ''
  let hintText = ''
  let questionStyle: Question['questionStyle'] = 'visual-equation'
  let targetNumber: number | undefined
  let patternSequence: number[] | undefined

  switch (topic) {
    case 'counting':
      visualLeft = Math.floor(Math.random() * maxNumber) + 1
      correctAnswer = visualLeft
      answerOptions = buildAnswerOptions(correctAnswer, maxNumber, optionCount, 1)
      promptText = 'Count and tap the number'
      hintText = 'Count slowly and match the number'
      break

    case 'addition':
      visualLeft = Math.floor(Math.random() * maxNumber) + 1
      visualRight = Math.floor(Math.random() * (maxNumber - visualLeft + 1)) + 1
      operator = '+'
      correctAnswer = visualLeft + visualRight
      answerOptions = buildAnswerOptions(correctAnswer, maxNumber, optionCount, 1)
      promptText = 'How many together?'
      hintText = 'Count all objects in both groups'
      break

    case 'subtraction':
      visualLeft = Math.floor(Math.random() * maxNumber) + 1
      visualRight = Math.floor(Math.random() * visualLeft) + 1
      operator = '-'
      correctAnswer = visualLeft - visualRight
      answerOptions = buildAnswerOptions(correctAnswer, maxNumber, optionCount, 0)
      promptText = 'How many left?'
      hintText = 'Start with the big group, then take away'
      break

    case 'which-has-more':
      visualLeft = getRandomInt(1, Math.max(2, maxNumber))
      visualRight = getRandomInt(1, Math.max(2, maxNumber))
      while (visualRight === visualLeft) {
        visualRight = getRandomInt(1, Math.max(2, maxNumber))
      }
      correctAnswer = Math.max(visualLeft, visualRight)
      answerOptions = [visualLeft, visualRight]
      promptText = 'Which side has more?'
      hintText = 'Pick the side with more objects'
      questionStyle = 'which-has-more'
      break

    case 'tap-the-number':
      targetNumber = getRandomInt(1, Math.max(3, maxNumber))
      visualLeft = targetNumber
      correctAnswer = targetNumber
      answerOptions = buildAnswerOptions(correctAnswer, Math.max(3, maxNumber), optionCount, 1)
      promptText = 'Tap the number you hear'
      hintText = 'Find the matching number'
      questionStyle = 'tap-the-number'
      break

    case 'finish-the-pattern':
      const sequenceStart = getRandomInt(1, Math.max(1, maxNumber - 3))
      patternSequence = [sequenceStart, sequenceStart + 1, sequenceStart + 2]
      correctAnswer = sequenceStart + 3
      visualLeft = patternSequence[patternSequence.length - 1]
      answerOptions = buildAnswerOptions(correctAnswer, Math.max(4, maxNumber), optionCount, 1)
      promptText = 'What comes next?'
      hintText = 'The pattern goes up by one'
      questionStyle = 'finish-the-pattern'
      break

    default:
      throw new Error(`Unknown topic: ${topic}`)
  }

  answerOptions = uniqueNumbers(answerOptions).slice(0, 2)
  if (!answerOptions.includes(correctAnswer)) {
    answerOptions[0] = correctAnswer
  }
  if (answerOptions.length === 1) {
    const fallbackOption = correctAnswer === minValueForTopic(topic) ? correctAnswer + 1 : correctAnswer - 1
    answerOptions.push(clamp(fallbackOption, minValueForTopic(topic), Math.max(maxNumber, correctAnswer + 1)))
  }

  const wrongAnswer = answerOptions.find((value) => value !== correctAnswer) ?? (correctAnswer + 1)

  return {
    visualLeft,
    visualRight,
    operator,
    correctAnswer,
    wrongAnswer,
    answerOptions,
    promptText,
    hintText,
    questionStyle,
    targetNumber,
    patternSequence,
    objectType,
    topic,
  }
}

function minValueForTopic(topic: TopicId): number {
  return topic === 'subtraction' ? 0 : 1
}
