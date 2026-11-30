import { describe, it, expect } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { localAssetStore } from './localAssets.js';

describe('separate local image files', () => {
  it('deduplicates nested uploads, preserves metadata, leaves non-images intact and round-trips portable exports', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'larpcraft-assets-test-'));
    try {
      const bytes = await sharp({ create: { width: 1200, height: 800, channels: 4, background: '#c87830' } }).png().toBuffer();
      const dataUrl = 'data:image/png;base64,' + bytes.toString('base64');
      const state = { title: 'Keep my text', image: { name: 'Art.png', kind: 'photo', dataUrl }, nested: [{ portrait: dataUrl }], pdf: 'data:application/pdf;base64,YQ==', builtin: '/images/outdoor/rt1.webp' };
      const store = localAssetStore(directory);
      const compact = await store.externalize(state);
      expect(compact.changed).toBe(true);
      expect(compact.state.nested[0].portrait).toBe(compact.state.image.dataUrl);
      expect(compact.state.image).toMatchObject({ name: 'Art.png', kind: 'photo' });
      expect(compact.state.pdf).toBe(state.pdf);
      expect(compact.state.builtin).toBe(state.builtin);
      expect(await fs.readdir(path.join(directory, 'assets'))).toHaveLength(1);
      expect(await store.inline(compact.state)).toEqual(state);
      expect((await store.externalize(compact.state)).changed).toBe(false);
      expect(state.image.dataUrl).toBe(dataUrl);
      await fs.writeFile(path.join(directory, 'archive-location.json'), JSON.stringify({ directory: path.join(directory, 'external-archive') }));
      expect(await store.archiveDirectory()).toBe(path.join(directory, 'external-archive'));
    } finally {
      if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('larpcraft-assets-test-')) throw new Error('Unexpected test directory');
      await fs.rm(directory, { recursive: true, force: true });
    }
  });
});
