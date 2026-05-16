/**
 * Generates a word search grid given a list of words and a grid size.
 * Tries to place all words horizontally or vertically (randomly).
 * Fills remaining empty spaces with random uppercase letters.
 */

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

type Direction = { x: number; y: number };
const DIRECTIONS: Direction[] = [
  { x: 1, y: 0 }, // Horizontal right
  { x: 0, y: 1 }, // Vertical down
  { x: 1, y: 1 }, // Diagonal down-right
  { x: -1, y: 0 }, // Horizontal left (reverse)
  { x: 0, y: -1 }, // Vertical up (reverse)
  { x: -1, y: -1 } // Diagonal up-left (reverse)
];

export function generateWordSearchGrid(words: string[], size: number): string[][] {
  if (size < 5) size = 5; // Minimum viable size
  if (size > 15) size = 15;

  // Initialize empty grid
  const grid: string[][] = Array(size)
    .fill(null)
    .map(() => Array(size).fill(""));

  // Sort words by length descending so we place largest words first
  const uppercaseWords = words
    .map((w) => w.toUpperCase().replace(/[^A-Z]/g, ""))
    .filter((w) => w.length > 0 && w.length <= size)
    .sort((a, b) => b.length - a.length);

  for (const word of uppercaseWords) {
    let placed = false;
    let attempts = 0;
    const maxAttempts = 100;

    while (!placed && attempts < maxAttempts) {
      // Pick random starting position and direction
      const startX = Math.floor(Math.random() * size);
      const startY = Math.floor(Math.random() * size);
      const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)]!;

      if (canPlaceWord(grid, word, startX, startY, dir, size)) {
        placeWord(grid, word, startX, startY, dir);
        placed = true;
      }
      attempts++;
    }

    if (!placed) {
      console.warn(`Could not place word: ${word}`);
      // Realistically we'd bubble this up to the UI, but for now we just skip
    }
  }

  // Fill remaining empty spots with random letters
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y]![x] === "") {
        grid[y]![x] = LETTERS[Math.floor(Math.random() * LETTERS.length)]!;
      }
    }
  }

  return grid;
}

function canPlaceWord(
  grid: string[][],
  word: string,
  startX: number,
  startY: number,
  dir: Direction,
  size: number
): boolean {
  // Check bounds
  const endX = startX + dir.x * (word.length - 1);
  const endY = startY + dir.y * (word.length - 1);

  if (endX < 0 || endX >= size || endY < 0 || endY >= size) {
    return false;
  }

  // Check overlap
  for (let i = 0; i < word.length; i++) {
    const checkX = startX + dir.x * i;
    const checkY = startY + dir.y * i;
    const charAtPos = grid[checkY]![checkX];

    // If pos is not empty AND doesn't match the required char, we can't place it
    if (charAtPos !== "" && charAtPos !== word[i]) {
      return false;
    }
  }

  return true;
}

function placeWord(
  grid: string[][],
  word: string,
  startX: number,
  startY: number,
  dir: Direction
): void {
  for (let i = 0; i < word.length; i++) {
    const px = startX + dir.x * i;
    const py = startY + dir.y * i;
    grid[py]![px] = word[i] as string;
  }
}
