export const isLocalImageAsset = value => typeof value === 'string' && /^\/api\/local-assets\/[a-f0-9]{64}\.(png|jpg|webp|gif|avif|svg|bmp|ico)$/.test(value);

function containsLocalImages(value) {
  if (typeof value === 'string') return isLocalImageAsset(value);
  if (Array.isArray(value)) return value.some(containsLocalImages);
  return Boolean(value && typeof value === 'object' && Object.values(value).some(containsLocalImages));
}

// JSON exports remain self-contained even though everyday local saves use file references.
export async function portableImages(value) {
  if (!containsLocalImages(value)) return value;
  const response = await fetch('/api/local-data/portable', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: value }),
  });
  if (!response.ok) throw new Error('Could not include the saved images in this export. Keep the local app running and try again.');
  return (await response.json()).state;
}
