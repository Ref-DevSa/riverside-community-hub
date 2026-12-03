// Client-side checks that mirror the server and bucket limits, so people get
// a clear message before a large file is sent.

export const IMAGE_UPLOAD = { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 2 * 1024 * 1024, label: 'JPG, PNG or WebP, up to 2 MB' };
export const DOCUMENT_UPLOAD = { types: ['image/jpeg', 'image/png', 'application/pdf'], maxBytes: 5 * 1024 * 1024, label: 'PDF, JPG or PNG, up to 5 MB' };

export function checkFile(file: File, rule: typeof IMAGE_UPLOAD): string | null {
  if (!rule.types.includes(file.type)) return `That file type is not accepted. Use ${rule.label}.`;
  if (file.size > rule.maxBytes) return `That file is too large. Use ${rule.label}.`;
  return null;
}

/**
 * Opens a private file in a new tab. The tab is opened straight away (inside the
 * click) so pop-up blockers allow it, then pointed at the short-lived link.
 */
export async function openPrivateFile(getLink: () => Promise<{ data: { url: string } }>) {
  const tab = window.open('about:blank', '_blank');
  try {
    const { data } = await getLink();
    if (tab) tab.location.href = data.url;
    else window.location.assign(data.url);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
