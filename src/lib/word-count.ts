/**
 * Word counting + keyword density for English and Bangla text.
 * Pure functions, run fully in the browser.
 */

export interface WordStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  /** Minutes at ~200 wpm (average adult reading speed). */
  readingMinutes: number;
  /** Minutes at ~130 wpm (average speaking speed). */
  speakingMinutes: number;
  topWords: Array<{ word: string; count: number; density: number }>;
}

// A word = run of letters/numbers (incl. Bangla block) with internal
// apostrophes/hyphens. Bangla vowel signs are combining marks (\p{M}),
// so they must be included or "বাংলা" would split apart.
const WORD_RE = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;

export function tokenizeWords(text: string): string[] {
  return text.match(WORD_RE) ?? [];
}

const STOP_WORDS = new Set([
  // English
  "the", "a", "an", "and", "or", "but", "if", "of", "at", "by", "for",
  "with", "to", "in", "on", "is", "are", "was", "were", "be", "been",
  "it", "its", "this", "that", "these", "those", "i", "you", "he", "she",
  "we", "they", "as", "from", "not", "no", "so", "do", "does", "did",
  "have", "has", "had", "will", "would", "can", "could", "my", "your",
  "his", "her", "our", "their", "me", "him", "us", "them",
  // Bangla
  "এবং", "ও", "আর", "কিন্তু", "যদি", "থেকে", "জন্য", "সাথে", "হয়", "হবে",
  "হয়েছে", "করা", "করে", "আমি", "তুমি", "সে", "আমরা", "তারা", "এই", "ওই",
  "একটি", "একটা", "না", "নয়", "কি", "কী", "যে", "তা", "তার", "আমার",
  "তোমার", "কোনো", "সব", "অনেক", "খুব", "আছে", "ছিল", "দিয়ে", "পরে",
  "আগে", "মধ্যে", "উপরে", "নিচে", "হতে", "হলে", "করতে", "করেন", "হন",
]);

export function analyzeText(text: string, topLimit = 10): WordStats {
  const words = tokenizeWords(text);
  const characters = [...text].length;
  const charactersNoSpaces = [...text.replace(/\s/gu, "")].length;

  // Sentence enders: . ! ? and Bangla danda । / ॥. A trailing fragment
  // with words but no ender still counts as a sentence.
  const enderRe = /[.!?।॥]+(?=\s|$)/gu;
  const sentenceEnds = text.match(enderRe)?.length ?? 0;
  const lastEnder = [...text.matchAll(enderRe)].pop();
  const tail = lastEnder ? text.slice(lastEnder.index + lastEnder[0].length) : text;
  const sentences =
    words.length === 0 ? 0 : sentenceEnds + (tokenizeWords(tail).length > 0 ? 1 : 0);

  const paragraphs =
    text.trim() === ""
      ? 0
      : text.split(/\n\s*\n/).filter((p) => p.trim() !== "").length;
  const lines = text === "" ? 0 : text.split(/\r\n|\r|\n/).length;

  const counts = new Map<string, number>();
  for (const word of words) {
    const key = word.toLowerCase();
    if (key.length < 2 || STOP_WORDS.has(key)) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const topWords = [...counts.entries()]
    .map(([word, count]) => ({
      word,
      count,
      density: words.length ? Math.round((count / words.length) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, topLimit);

  return {
    words: words.length,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    readingMinutes: words.length / 200,
    speakingMinutes: words.length / 130,
    topWords,
  };
}
