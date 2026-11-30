import { promises as fs, createReadStream } from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';

const TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon' };
const EXTENSIONS = { ...Object.fromEntries(Object.entries(TYPES).map(([ext, mime]) => [mime, ext])), 'image/jpg': 'jpg', 'image/vnd.microsoft.icon': 'ico' };
export const assetName = value => typeof value === 'string' ? value.match(/^\/api\/local-assets\/([a-f0-9]{64}\.(?:png|jpg|webp|gif|avif|svg|bmp|ico))$/)?.[1] : null;
export const digest = text => createHash('sha256').update(text).digest('hex');

export async function atomicWrite(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  const handle = await fs.open(temporary, 'wx');
  try { await handle.writeFile(text); await handle.sync(); } finally { await handle.close(); }
  try { await fs.rename(temporary, file); } catch (error) { await fs.unlink(temporary).catch(() => {}); throw error; }
}

export function localAssetStore(directory) {
  const folder = path.join(directory, 'assets');
  const known = new Set(), previews = new Map();
  let archiveRoot;
  async function archiveDirectory() {
    if (!archiveRoot) {
      try {
        const config = JSON.parse(await fs.readFile(path.join(directory, 'archive-location.json'), 'utf8'));
        if (!path.isAbsolute(config.directory)) throw new Error('Archive directory must be an absolute path');
        archiveRoot = config.directory;
      } catch (error) { if (error.code !== 'ENOENT') throw error; archiveRoot = directory; }
    }
    return archiveRoot;
  }
  async function preserve(file, text) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, text, { flag: 'wx' }).catch(error => { if (error.code !== 'EEXIST') throw error; });
  }
  async function transform(value, convert) {
    if (typeof value === 'string') return convert(value);
    if (Array.isArray(value)) { const result = []; for (const item of value) result.push(await transform(item, convert)); return result; }
    if (value && typeof value === 'object') {
      const result = {};
      for (const [key, item] of Object.entries(value)) Object.defineProperty(result, key, { value: await transform(item, convert), enumerable: true, writable: true, configurable: true });
      return result;
    }
    return value;
  }
  async function externalize(value) {
    let changed = false;
    const state = await transform(value, async text => {
      if (!text.startsWith('data:image/')) return text;
      const match = text.match(/^data:(image\/[a-zA-Z0-9.+-]+)(;base64)?,([\s\S]*)$/);
      const ext = match && EXTENSIONS[match[1].toLowerCase()];
      if (!ext) return text;
      let bytes;
      try { bytes = match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3]), 'utf8'); } catch { return text; }
      if (!bytes.length) return text;
      const name = `${digest(bytes)}.${ext}`;
      if (!known.has(name)) {
        const file = path.join(folder, name);
        try { await fs.access(file); } catch { await atomicWrite(file, bytes); }
        known.add(name);
      }
      changed = true;
      return `/api/local-assets/${name}`;
    });
    return { state, changed };
  }
  async function inline(value) {
    const images = new Map();
    return transform(value, async text => {
      const name = assetName(text);
      if (!name) return text;
      if (!images.has(name)) images.set(name, fs.readFile(path.join(folder, name)).then(bytes => `data:${TYPES[name.split('.').at(-1)]};base64,${bytes.toString('base64')}`));
      return images.get(name);
    });
  }
  async function serve(req, res, pathname) {
    const match = pathname.match(/^\/api\/local-assets\/([a-f0-9]{64}\.(png|jpg|webp|gif|avif|svg|bmp|ico))(?:\.(480|960)\.webp)?$/);
    if (!match) { res.statusCode = 404; res.end(); return; }
    const [, name, ext, size] = match;
    let file = path.join(folder, name), mime = TYPES[ext];
    if (size) {
      const target = `${file}.${size}.webp`;
      try { await fs.access(target); } catch {
        if (!previews.has(target)) previews.set(target, sharp(file).rotate().resize({ width: Number(size), height: Number(size), fit: 'inside', withoutEnlargement: true }).webp({ quality: size === '480' ? 80 : 86 }).toBuffer().then(bytes => atomicWrite(target, bytes)).finally(() => previews.delete(target)));
        try { await previews.get(target); } catch { /* Keep the original available if its format cannot be resized. */ }
      }
      try { await fs.access(target); file = target; mime = 'image/webp'; } catch { /* Original fallback. */ }
    }
    try {
      const stat = await fs.stat(file);
      const etag = `"${path.basename(file)}"`;
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.setHeader('ETag', etag);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (req.headers['if-none-match'] === etag) { res.statusCode = 304; res.end(); return; }
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Length', stat.size);
      if (ext === 'svg') res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
      createReadStream(file).on('error', () => res.destroy()).pipe(res);
    } catch (error) { if (error.code !== 'ENOENT') throw error; res.statusCode = 404; res.end(); }
  }
  return { externalize, inline, serve, archiveDirectory, preserve };
}
