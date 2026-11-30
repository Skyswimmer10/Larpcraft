import { describe, it, expect } from 'vitest';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'node:http';
import { localDataPlugin } from './localData.js';
import sharp from 'sharp';

describe('local disk persistence', () => {
  it('shares images across clients, preserves previous data, archives drafts, and rejects stale or foreign writes', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'larpcraft-disk-test-'));
    const original = { images: { sample: { dataUrl: 'data:image/png;base64,aGVsbG8=' } }, name: 'Original' };
    await fs.writeFile(path.join(directory, 'library.json'), JSON.stringify(original));
    let middleware;
    localDataPlugin(directory).configureServer({ middlewares: { use: handler => { middleware = handler; } } });
    const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const request = (name, data, headers = {}) => fetch(`${origin}/api/local-data/${name}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data) } : undefined);
    try {
      const a = await (await request('library')).json();
      const b = await (await request('library')).json();
      const compactOriginal = a.state;
      const imagePath = compactOriginal.images.sample.dataUrl;
      expect(imagePath).toMatch(/^\/api\/local-assets\/[a-f0-9]{64}\.png$/);
      expect(await (await fetch(origin + imagePath)).text()).toBe('hello');
      const originals = await fs.readdir(path.join(directory, 'image-migration-backups'));
      expect(originals).toHaveLength(1);
      expect(JSON.parse(await fs.readFile(path.join(directory, 'image-migration-backups', originals[0]), 'utf8'))).toEqual(original);
      const edit = { ...compactOriginal, name: 'Edited in Brave' };
      expect((await request('library', { revision: a.revision, state: edit })).status).toBe(200);
      expect((await (await request('library')).json()).state).toEqual(edit);
      expect(JSON.parse(await fs.readFile(path.join(directory, 'library.previous.json'), 'utf8'))).toEqual(compactOriginal);
      expect((await request('library', { revision: b.revision, state: { name: 'Stale Codex tab' } })).status).toBe(409);
      expect(JSON.parse(await fs.readFile(path.join(directory, 'library.json'), 'utf8'))).toEqual(edit);
      expect((await request('archive', { state: original })).status).toBe(200);
      expect((await fs.readdir(path.join(directory, 'browser-backups'))).length).toBe(1);
      const portable = await (await request('portable', { state: edit })).json();
      expect(portable.state).toEqual({ ...original, name: 'Edited in Brave' });
      expect((await fs.readdir(path.join(directory, 'assets'))).length).toBe(1);
      expect((await fetch(origin + imagePath, { headers: { Origin: 'https://example.com' } })).status).toBe(403);
      expect((await fetch(origin + '/api/local-assets/invalid.png')).status).toBe(404);
      expect((await request('library', { revision: a.revision, state: {} }, { Origin: 'https://example.com' })).status).toBe(403);
      expect((await request('unknown')).status).toBe(404);
    } finally {
      await new Promise(resolve => server.close(resolve));
      // Only remove the unique test directory created above.
      if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('larpcraft-disk-test-')) throw new Error('Unexpected test directory');
      await fs.rm(directory, { recursive: true, force: true });
    }
  });
});

it('externalizes new uploads, caches correctly sized previews, and exports the original bytes', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'larpcraft-disk-test-'));
  await fs.writeFile(path.join(directory, 'library.json'), '{}');
  let middleware;
  localDataPlugin(directory).configureServer({ middlewares: { use: handler => { middleware = handler; } } });
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const post = (name, data) => fetch(`${origin}/api/local-data/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  try {
    const initial = await (await fetch(origin + '/api/local-data/library')).json();
    const bytes = await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#177c94' } }).png().toBuffer();
    const source = `data:image/png;base64,${bytes.toString('base64')}`;
    const saved = await (await post('library', { revision: initial.revision, state: { portrait: source, name: 'Keep this text' } })).json();
    expect(saved.state.portrait).toMatch(/^\/api\/local-assets\/[a-f0-9]{64}\.png$/);
    expect(saved.state.name).toBe('Keep this text');
    for (const size of [480, 960]) {
      const response = await fetch(`${origin}${saved.state.portrait}.${size}.webp`);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/webp');
      expect(response.headers.get('cache-control')).toContain('immutable');
      const preview = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
      expect(preview.width).toBe(size);
      expect(preview.height).toBe(Math.round(size * 800 / 1200));
      const cached = await fetch(`${origin}${saved.state.portrait}.${size}.webp`, { headers: { 'If-None-Match': response.headers.get('etag') } });
      expect(cached.status).toBe(304);
    }
    const portable = await (await post('portable', { state: saved.state })).json();
    expect(portable.state).toEqual({ portrait: source, name: 'Keep this text' });
    expect(Buffer.from(await (await fetch(origin + saved.state.portrait)).arrayBuffer())).toEqual(bytes);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('larpcraft-disk-test-')) throw new Error('Unexpected test directory');
    await fs.rm(directory, { recursive: true, force: true });
  }
});

it('leaves the original save intact if preserving its migration backup fails', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'larpcraft-disk-test-'));
  const original = JSON.stringify({ portrait: 'data:image/png;base64,aGVsbG8=', title: 'Do not change' });
  await fs.writeFile(path.join(directory, 'library.json'), original);
  await fs.writeFile(path.join(directory, 'blocked'), 'not a directory');
  await fs.writeFile(path.join(directory, 'archive-location.json'), JSON.stringify({ directory: path.join(directory, 'blocked') }));
  let middleware;
  localDataPlugin(directory).configureServer({ middlewares: { use: handler => { middleware = handler; } } });
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    expect((await fetch(`http://127.0.0.1:${server.address().port}/api/local-data/library`)).status).toBe(500);
    expect(await fs.readFile(path.join(directory, 'library.json'), 'utf8')).toBe(original);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('larpcraft-disk-test-')) throw new Error('Unexpected test directory');
    await fs.rm(directory, { recursive: true, force: true });
  }
});
