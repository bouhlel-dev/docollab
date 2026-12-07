import * as Y from 'yjs';

type XmlNode = Y.XmlElement | Y.XmlText | Y.XmlHook;

function collectText(node: XmlNode): string[] {
  if (node instanceof Y.XmlText) return [node.toString()];
  if (node instanceof Y.XmlHook) return [];
  return node.toArray().flatMap(collectText);
}

export function docTextStats(document: Y.Doc): {
  wordCount: number;
  characterCount: number;
  preview: string;
} {
  const text = document
    .getXmlFragment('default')
    .toArray()
    .flatMap(collectText)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const characterCount = text.length;
  const wordCount = text ? text.split(' ').filter(Boolean).length : 0;
  const preview = text.slice(0, 120);
  return { wordCount, characterCount, preview };
}
