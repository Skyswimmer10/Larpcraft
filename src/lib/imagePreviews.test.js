import { it, expect, vi } from 'vitest';
import { ImagePreviewCache, preparedImageSource } from './imagePreviews.js';

it('uses prepared files for catalogue cards, inspectors and stored uploads', () => {
  expect(preparedImageSource('/images/outdoor/rt1-multi-rope-bucket-suspension.webp')).toContain('/thumbs/');
  expect(preparedImageSource('/images/outdoor/rt1-multi-rope-bucket-suspension.webp', 960)).toContain('/previews/');
  const local = '/api/local-assets/' + 'a'.repeat(64) + '.png';
  expect(preparedImageSource(local)).toBe(local + '.480.webp');
  expect(preparedImageSource('https://example.com/picture.png')).toBeNull();
});

it('shares preview work and reuses a released preview when scrolling back', async () => {
  const render = vi.fn(async () => ({ url: 'blob:one', bytes: 20 }));
  const cache = new ImagePreviewCache({ render, revoke: vi.fn() });
  const a = cache.acquire('photo', 480), b = cache.acquire('photo', 480);
  expect(await a.ready).toBe('blob:one'); expect(await b.ready).toBe('blob:one');
  a.release(); b.release();
  const c = cache.acquire('photo', 480); expect(await c.ready).toBe('blob:one'); c.release();
  expect(render).toHaveBeenCalledTimes(1);
});

it('skips abandoned queued work and never revokes a preview that is still displayed', async () => {
  let finish;
  const revoke = vi.fn(), render = vi.fn(source => source === 'first' ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({ url: 'blob:' + source, bytes: 10 }));
  const cache = new ImagePreviewCache({ render, revoke, maxEntries: 1 });
  const a = cache.acquire('first', 480); await Promise.resolve();
  const abandoned = cache.acquire('abandoned', 480); abandoned.release();
  finish({ url: 'blob:first', bytes: 10 }); await a.ready; await abandoned.ready;
  const b = cache.acquire('second', 480); await b.ready;
  expect(render.mock.calls.map(([source]) => source)).toEqual(['first', 'second']);
  expect(revoke).not.toHaveBeenCalled();
  a.release(); expect(revoke).toHaveBeenCalledWith('blob:first'); b.release();
});
