/**
 * Scrambles a given word by shuffling its characters.
 * Ensures the scrambled word is not identical to the original word,
 * unless the word consists of all identical characters (e.g., "aaa").
 */
export function scrambleWord(word: string): string {
  if (!word || word.length <= 1) {
    return word;
  }

  const chars = word.split("");

  // Check if all characters are the same
  const allSame = chars.every((c) => c === chars[0]);
  if (allSame) {
    return word;
  }

  let scrambled = word;
  let attempts = 0;

  // Try up to 10 times to get a word that isn't the original
  while (scrambled === word && attempts < 10) {
    // Fisher-Yates shuffle
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = chars[i];
      chars[i] = chars[j] as string;
      chars[j] = temp as string;
    }
    scrambled = chars.join("");
    attempts++;
  }

  // Fallback if random shuffle didn't work (extremely rare but possible)
  if (scrambled === word) {
    // Just swap the first two different characters we find
    for (let i = 0; i < chars.length - 1; i++) {
      if (chars[i] !== chars[i + 1]) {
        const temp = chars[i];
        chars[i] = chars[i + 1] as string;
        chars[i + 1] = temp as string;
        break;
      }
    }
    scrambled = chars.join("");
  }

  return scrambled;
}
