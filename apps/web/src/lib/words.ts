const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const cjkCharacters = trimmed.match(CJK)?.length ?? 0;
  const latinWords = trimmed
    .replace(CJK, ' ')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return cjkCharacters + latinWords;
}

export function countCharacters(text: string): number {
  return Array.from(text.replace(/\s/g, '')).length;
}
