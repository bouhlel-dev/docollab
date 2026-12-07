export function collabUrl(): string {
  const explicit = (import.meta.env.VITE_COLLAB_URL as string | undefined)?.trim();
  if (explicit) return explicit;
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/collab`;
}
