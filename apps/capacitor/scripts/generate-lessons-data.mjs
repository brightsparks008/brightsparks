import { promises as fs } from 'node:fs'
import path from 'node:path'

const rootDir = process.cwd()
const lessonsDir = path.join(rootDir, 'public', 'lessons')
const outputPath = path.join(rootDir, 'public', 'data', 'lessons-data.json')

const collectionVisuals = {
  'mathematics-lessons-and-quiz': {
    emoji: '🧮',
    iconName: 'calculator',
    accentColor: '#8b5cf6',
    gradient: 'from-violet-500 to-fuchsia-500',
    imagePath: '/scenes/world-scene.png'
  },
  'values-education-animation': {
    emoji: '🌟',
    iconName: 'sparkles',
    accentColor: '#f59e0b',
    gradient: 'from-amber-400 to-orange-500',
    imagePath: '/images/mascot-thumbsup.png'
  }
}

const gradeVisuals = {
  kindergarten: {
    emoji: '🌱',
    iconName: 'flower-2',
    accentColor: '#22c55e',
    gradient: 'from-emerald-400 to-lime-400',
    imagePath: '/scenes/scene 1.png',
    characterImagePath: '/images/little-learners.png'
  },
  grade1: {
    emoji: '🚀',
    iconName: 'rocket',
    accentColor: '#3b82f6',
    gradient: 'from-sky-400 to-blue-500',
    imagePath: '/scenes/scene 2.png',
    characterImagePath: '/images/little-learners.png'
  }
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, ' ').trim()
}

function normalizeDisplayText(value) {
  return normalizeWhitespace(value)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
}

function toSlug(value) {
  return normalizeDisplayText(value)
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function toPublicPath(filePath) {
  return `/${path.relative(path.join(rootDir, 'public'), filePath).split(path.sep).join('/')}`
}

function stripExtension(fileName) {
  return fileName.replace(/\.[^.]+$/, '')
}

function createVisual(overrides) {
  return {
    emoji: overrides.emoji,
    iconName: overrides.iconName,
    accentColor: overrides.accentColor,
    gradient: overrides.gradient,
    imagePath: overrides.imagePath ?? null,
    characterImagePath: overrides.characterImagePath ?? null
  }
}

function getCollectionVisual(collectionId) {
  return createVisual(collectionVisuals[collectionId])
}

function getGradeVisual(gradeId) {
  return createVisual(
    gradeVisuals[gradeId] ?? {
      emoji: '📚',
      iconName: 'book-open',
      accentColor: '#6366f1',
      gradient: 'from-indigo-400 to-violet-500',
      imagePath: '/scenes/world-scene.png',
      characterImagePath: '/images/mascot-icon.png'
    }
  )
}

function getUnitVisual(unitLabel, gradeId) {
  const normalized = normalizeDisplayText(unitLabel).toLowerCase()
  const gradeVisual = getGradeVisual(gradeId)

  if (normalized.includes('number sense') || normalized.includes('counting')) {
    return createVisual({
      emoji: '🔢',
      iconName: 'hash',
      accentColor: '#06b6d4',
      gradient: 'from-cyan-400 to-sky-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('addition')) {
    return createVisual({
      emoji: '➕',
      iconName: 'plus-circle',
      accentColor: '#22c55e',
      gradient: 'from-green-400 to-emerald-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('subtraction')) {
    return createVisual({
      emoji: '➖',
      iconName: 'minus-circle',
      accentColor: '#f97316',
      gradient: 'from-orange-400 to-amber-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('place value') || normalized.includes('number relationships')) {
    return createVisual({
      emoji: '🧱',
      iconName: 'blocks',
      accentColor: '#ec4899',
      gradient: 'from-pink-400 to-rose-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('measurement') || normalized.includes('comparison')) {
    return createVisual({
      emoji: '📏',
      iconName: 'ruler',
      accentColor: '#14b8a6',
      gradient: 'from-teal-400 to-cyan-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('geometry') || normalized.includes('shapes') || normalized.includes('spatial')) {
    return createVisual({
      emoji: '🔷',
      iconName: 'shapes',
      accentColor: '#8b5cf6',
      gradient: 'from-violet-400 to-purple-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('data') || normalized.includes('sorting') || normalized.includes('patterns')) {
    return createVisual({
      emoji: '📊',
      iconName: 'chart-column',
      accentColor: '#0ea5e9',
      gradient: 'from-sky-400 to-cyan-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  if (normalized.includes('problem solving') || normalized.includes('mathematical thinking')) {
    return createVisual({
      emoji: '🧩',
      iconName: 'puzzle',
      accentColor: '#f43f5e',
      gradient: 'from-rose-400 to-pink-500',
      imagePath: gradeVisual.imagePath,
      characterImagePath: gradeVisual.characterImagePath
    })
  }

  return createVisual({
    emoji: gradeVisual.emoji,
    iconName: gradeVisual.iconName,
    accentColor: gradeVisual.accentColor,
    gradient: gradeVisual.gradient,
    imagePath: gradeVisual.imagePath,
    characterImagePath: gradeVisual.characterImagePath
  })
}

function getMathLessonVisual(title, gradeId, unitLabel) {
  const normalized = normalizeDisplayText(title).toLowerCase()
  const unitVisual = getUnitVisual(unitLabel, gradeId)

  if (normalized.includes('time')) {
    return createVisual({ ...unitVisual, emoji: '⏰', iconName: 'clock-3' })
  }

  if (normalized.includes('money') || normalized.includes('coins')) {
    return createVisual({ ...unitVisual, emoji: '🪙', iconName: 'coins' })
  }

  if (normalized.includes('word problems')) {
    return createVisual({ ...unitVisual, emoji: '💭', iconName: 'message-circle-more' })
  }

  if (normalized.includes('patterns')) {
    return createVisual({ ...unitVisual, emoji: '🟨', iconName: 'gallery-horizontal' })
  }

  if (normalized.includes('shapes')) {
    return createVisual({ ...unitVisual, emoji: '🔺', iconName: 'triangle' })
  }

  if (normalized.includes('graphs') || normalized.includes('charts') || normalized.includes('data')) {
    return createVisual({ ...unitVisual, emoji: '📈', iconName: 'chart-column-big' })
  }

  if (normalized.includes('measure')) {
    return createVisual({ ...unitVisual, emoji: '📐', iconName: 'ruler-dimension-line' })
  }

  if (normalized.includes('addition') || normalized.includes('adding')) {
    return createVisual({ ...unitVisual, emoji: '➕', iconName: 'plus-circle' })
  }

  if (normalized.includes('subtraction') || normalized.includes('subtracting')) {
    return createVisual({ ...unitVisual, emoji: '➖', iconName: 'minus-circle' })
  }

  if (normalized.includes('count')) {
    return createVisual({ ...unitVisual, emoji: '🔢', iconName: 'hash' })
  }

  return unitVisual
}

function getValuesLessonVisual(title) {
  const normalized = normalizeDisplayText(title).toLowerCase()

  if (normalized.includes('honesty')) {
    return createVisual({
      emoji: '🤝',
      iconName: 'handshake',
      accentColor: '#f59e0b',
      gradient: 'from-amber-400 to-yellow-500',
      imagePath: '/images/mascot-thumbsup.png',
      characterImagePath: '/images/mascot-icon.png'
    })
  }

  if (normalized.includes('respect')) {
    return createVisual({
      emoji: '🙌',
      iconName: 'heart-handshake',
      accentColor: '#a855f7',
      gradient: 'from-fuchsia-400 to-violet-500',
      imagePath: '/images/mascot-thumbsup.png',
      characterImagePath: '/images/mascot-icon.png'
    })
  }

  if (normalized.includes('responsibility')) {
    return createVisual({
      emoji: '✅',
      iconName: 'badge-check',
      accentColor: '#10b981',
      gradient: 'from-emerald-400 to-green-500',
      imagePath: '/images/mascot-thumbsup.png',
      characterImagePath: '/images/mascot-icon.png'
    })
  }

  if (normalized.includes('discipline')) {
    return createVisual({
      emoji: '🎯',
      iconName: 'target',
      accentColor: '#ef4444',
      gradient: 'from-rose-400 to-red-500',
      imagePath: '/images/mascot-thumbsup.png',
      characterImagePath: '/images/mascot-icon.png'
    })
  }

  return getCollectionVisual('values-education-animation')
}

function parseGrade(dirName) {
  const normalized = normalizeDisplayText(dirName)
  const lower = normalized.toLowerCase()

  if (lower === 'kindergarten') {
    return {
      id: 'kindergarten',
      label: 'Kindergarten',
      order: 0
    }
  }

  const gradeMatch = normalized.match(/^Grade\s+(\d+)$/i)

  if (gradeMatch) {
    const gradeNumber = Number(gradeMatch[1])

    return {
      id: `grade${gradeNumber}`,
      label: `Grade ${gradeNumber}`,
      order: gradeNumber
    }
  }

  return {
    id: toSlug(normalized),
    label: normalized,
    order: 999
  }
}

function parseUnit(dirName) {
  let remainder = normalizeDisplayText(dirName)
  const codeMatch = remainder.match(/^([A-Za-z]+\d+)/)
  const code = codeMatch ? codeMatch[1].toUpperCase() : null

  if (codeMatch) {
    remainder = remainder.slice(codeMatch[0].length)
  }

  remainder = remainder.replace(/^[\s.\-\u2013\u2014]+/, '')

  const orderMatch = remainder.match(/^(\d+)/)
  const order = orderMatch
    ? Number(orderMatch[1])
    : code
      ? Number(code.replace(/^\D+/, ''))
      : 999

  if (orderMatch) {
    remainder = remainder.slice(orderMatch[0].length)
    remainder = remainder.replace(/^[\s.)\-\u2013\u2014]+/, '')
  }

  return {
    id: toSlug(`${code ?? 'unit'}-${remainder || dirName}`),
    code,
    label: remainder || normalizeDisplayText(dirName),
    order
  }
}

function cleanMathLessonTitle(fileName) {
  return normalizeDisplayText(
    stripExtension(fileName)
      .replace(/\s+Grade\s+\d+\s+Math\s+Lesson\s+Plan$/i, '')
      .replace(/\s+Kindergarten\s+Math\s+Lesson$/i, '')
      .replace(/^K-/, '')
  )
}

function cleanValuesTitle(fileName) {
  return normalizeDisplayText(
    stripExtension(fileName)
      .replace(/^Values\s+Ed\.\s*/i, '')
      .replace(/\s+Animation$/i, '')
  )
}

async function walk(dirPath) {
  const dirEntries = await fs.readdir(dirPath, { withFileTypes: true })
  const nestedPaths = await Promise.all(
    dirEntries.map(async entry => {
      const fullPath = path.join(dirPath, entry.name)
      return entry.isDirectory() ? walk(fullPath) : [fullPath]
    })
  )

  return nestedPaths.flat()
}

function buildMathCollection(files) {
  const gradeMap = new Map()
  const lessons = []
  const collectionVisual = getCollectionVisual('mathematics-lessons-and-quiz')

  for (const filePath of files) {
    const relativeParts = path.relative(lessonsDir, filePath).split(path.sep)
    const [, gradeDir, unitDir, fileName] = relativeParts

    if (!gradeDir || !unitDir || !fileName) {
      continue
    }

    const grade = parseGrade(gradeDir)
    const unit = parseUnit(unitDir)
    const title = cleanMathLessonTitle(fileName)
    const slug = toSlug(title)
    const extension = path.extname(fileName).slice(1).toLowerCase()
    const gradeVisual = getGradeVisual(grade.id)
    const unitVisual = getUnitVisual(unit.label, grade.id)
    const lessonVisual = getMathLessonVisual(title, grade.id, unit.label)
    const lesson = {
      id: `${grade.id}-${unit.id}-${slug}`,
      slug,
      title,
      fileName,
      format: extension,
      type: extension === 'mp4' ? 'video' : 'document',
      subjectId: 'mathematics-lessons-and-quiz',
      subjectLabel: 'Mathematics Lessons and Quiz',
      gradeId: grade.id,
      gradeLabel: grade.label,
      gradeOrder: grade.order,
      unitId: unit.id,
      unitCode: unit.code,
      unitLabel: unit.label,
      unitOrder: unit.order,
      assetPath: toPublicPath(filePath),
      visual: lessonVisual
    }

    if (!gradeMap.has(grade.id)) {
      gradeMap.set(grade.id, {
        id: grade.id,
        label: grade.label,
        order: grade.order,
        visual: gradeVisual,
        units: new Map()
      })
    }

    const gradeEntry = gradeMap.get(grade.id)

    if (!gradeEntry.units.has(unit.id)) {
      gradeEntry.units.set(unit.id, {
        id: unit.id,
        code: unit.code,
        label: unit.label,
        order: unit.order,
        visual: unitVisual,
        lessons: []
      })
    }

    gradeEntry.units.get(unit.id).lessons.push(lesson)
    lessons.push(lesson)
  }

  const grades = [...gradeMap.values()]
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
    .map(grade => ({
      id: grade.id,
      label: grade.label,
      order: grade.order,
      visual: grade.visual,
      units: [...grade.units.values()]
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
        .map(unit => ({
          id: unit.id,
          code: unit.code,
          label: unit.label,
          order: unit.order,
          visual: unit.visual,
          lessons: unit.lessons.sort((a, b) => a.title.localeCompare(b.title))
        }))
    }))

  return {
    id: 'mathematics-lessons-and-quiz',
    label: 'Mathematics Lessons and Quiz',
    type: 'documents',
    lessonCount: lessons.length,
    visual: collectionVisual,
    grades,
    lessons: lessons.sort((a, b) => {
      if (a.gradeOrder !== b.gradeOrder) {
        return a.gradeOrder - b.gradeOrder
      }

      if (a.unitOrder !== b.unitOrder) {
        return a.unitOrder - b.unitOrder
      }

      return a.title.localeCompare(b.title)
    })
  }
}

function buildValuesCollection(files) {
  const lessons = files
    .map(filePath => {
      const fileName = path.basename(filePath)
      const title = cleanValuesTitle(fileName)
      const slug = toSlug(title)
      const extension = path.extname(fileName).slice(1).toLowerCase()

      return {
        id: `values-education-animation-${slug}`,
        slug,
        title,
        fileName,
        format: extension,
        type: extension === 'mp4' ? 'video' : 'document',
        subjectId: 'values-education-animation',
        subjectLabel: 'Values Education Animation',
        gradeId: null,
        gradeLabel: null,
        gradeOrder: null,
        unitId: null,
        unitCode: null,
        unitLabel: null,
        unitOrder: null,
        assetPath: toPublicPath(filePath),
        visual: getValuesLessonVisual(title)
      }
    })
    .sort((a, b) => a.title.localeCompare(b.title))

  return {
    id: 'values-education-animation',
    label: 'Values Education Animation',
    type: 'videos',
    lessonCount: lessons.length,
    visual: getCollectionVisual('values-education-animation'),
    lessons
  }
}

async function main() {
  const allFiles = await walk(lessonsDir)
  const lessonFiles = allFiles.filter(filePath => ['.docx', '.mp4'].includes(path.extname(filePath).toLowerCase()))

  const mathFiles = lessonFiles.filter(filePath =>
    path.relative(lessonsDir, filePath).split(path.sep)[0] === 'Mathematics Lessons and Quiz'
  )
  const valuesFiles = lessonFiles.filter(filePath =>
    path.relative(lessonsDir, filePath).split(path.sep)[0] === 'Values Education Animation'
  )

  const collections = [
    buildMathCollection(mathFiles),
    buildValuesCollection(valuesFiles)
  ]

  const lessons = collections.flatMap(collection => collection.lessons)

  const data = {
    generatedAt: new Date().toISOString(),
    basePath: '/lessons',
    totalLessons: lessons.length,
    collections,
    lessons
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true })
  await fs.writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')

  console.log(`Generated ${data.totalLessons} lessons at ${path.relative(rootDir, outputPath)}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
