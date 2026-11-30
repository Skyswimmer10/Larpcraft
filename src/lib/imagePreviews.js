import prepared from '../data/imagePreviews.json';
import { isLocalImageAsset } from './localImageAssets.js';

export function preparedImageSource(source, maxSize = 480) {
  const size = maxSize <= 480 ? 480 : 960;
  if (isLocalImageAsset(source)) return `${source}.${size}.webp`;
  return prepared[source]?.[size] || null;
}

async function renderPreview(source, maxSize) {
  let original;
  try {
    const response = await fetch(source);
    if (!response.ok) throw new Error('Image could not be loaded');
    const blobSource = await response.blob();
    if (blobSource.type === 'image/svg+xml') {
      original = new Image(); original.src = source; await original.decode();
    } else original = await createImageBitmap(blobSource);
    const width = original.naturalWidth || original.width, height = original.naturalHeight || original.height;
    const scale = Math.min(1, maxSize / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext('2d').drawImage(original, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.9));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error('Preview encoding failed');
    return { url: URL.createObjectURL(blob), bytes: blob.size };
  } finally {
    if (original?.close) original.close();
    else if (original) original.src = '';
  }
}

// Fallback for imported/external images: share work and retain a bounded LRU cache.
// Active image leases are never revoked; queued work with no viewers is skipped.
export class ImagePreviewCache {
  constructor({ maxBytes = 16 * 1024 * 1024, maxEntries = 48, render = renderPreview, revoke = url => URL.revokeObjectURL(url) } = {}) {
    Object.assign(this, { maxBytes, maxEntries, render, revoke }); this.entries = new Map(); this.queue = Promise.resolve();
  }
  trim() {
    let bytes = [...this.entries.values()].reduce((sum, entry) => sum + entry.bytes, 0);
    for (const [key, entry] of this.entries) {
      if (bytes <= this.maxBytes && this.entries.size <= this.maxEntries) break;
      if (!entry.users && entry.url) { this.entries.delete(key); bytes -= entry.bytes; this.revoke(entry.url); }
    }
  }
  acquire(source, size) {
    const key = `${size}:${source}`;
    let entry = this.entries.get(key);
    if (!entry) {
      entry = { users: 0, bytes: key.length * 2, url: null };
      this.entries.set(key, entry);
      entry.ready = this.queue.then(async () => {
        if (!entry.users) { this.entries.delete(key); return null; }
        try {
          const result = await this.render(source, size);
          entry.url = result.url; entry.bytes += result.bytes; this.trim(); return entry.url;
        } catch (error) { this.entries.delete(key); throw error; }
      });
      this.queue = entry.ready.then(() => {}, () => {});
    } else { this.entries.delete(key); this.entries.set(key, entry); }
    entry.users++;
    let released = false;
    return { ready: entry.ready, release: () => { if (!released) { released = true; entry.users--; this.trim(); } } };
  }
}
export const imagePreviewCache = new ImagePreviewCache();
