import { it, expect, vi, afterEach } from 'vitest';
import { portableImages } from './localImageAssets.js';
afterEach(() => vi.unstubAllGlobals());
it('leaves ordinary workspace data untouched without a request', async () => {
  const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
  const state = { image: { dataUrl: 'data:image/png;base64,YQ==' }, text: 'My story' };
  expect(await portableImages(state)).toBe(state); expect(fetch).not.toHaveBeenCalled();
});
it('resolves stored images for portable export and reports missing assets instead of exporting broken links', async () => {
  const state = { image: { dataUrl: '/api/local-assets/' + 'a'.repeat(64) + '.png' } };
  const embedded = { image: { dataUrl: 'data:image/png;base64,YQ==' } };
  const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ state: embedded }) }).mockResolvedValueOnce({ ok: false });
  vi.stubGlobal('fetch', fetch);
  expect(await portableImages(state)).toEqual(embedded);
  expect(JSON.parse(fetch.mock.calls[0][1].body).state).toEqual(state);
  await expect(portableImages(state)).rejects.toThrow('include the saved images');
});
