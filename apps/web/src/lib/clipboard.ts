export function documentLink(documentId: string, shareToken?: string | null): string {
  const { origin } = window.location;
  const base = `${origin}/doc/${encodeURIComponent(documentId)}`;
  if (!shareToken) return base;
  return `${base}?share=${encodeURIComponent(shareToken)}`;
}

/** Clipboard write with a legacy fallback for non-secure contexts. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall through to the legacy path */
    }
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}
