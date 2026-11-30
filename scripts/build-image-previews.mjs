import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(root, 'public');
async function scan(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (['thumbs', 'previews', 'node_modules'].includes(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await scan(file));
    else if (/\.(png|jpe?g|webp|avif|svg)$/i.test(entry.name)) files.push(file);
  }
  return files;
}
const files = (await scan(publicRoot)).sort();
const manifest = {}; let cursor = 0, originals = 0, small = 0;
async function worker() {
  while (cursor < files.length) {
    const file = files[cursor++], stat = await fs.stat(file);
    const relative = path.relative(publicRoot, file).split(path.sep).join('/');
    const versions = {};
    for (const [size, folder, quality] of [[480, 'thumbs', 80], [960, 'previews', 86]]) {
      const destination = path.join(path.dirname(file), folder, `${path.basename(file)}.webp`);
      await fs.mkdir(path.dirname(destination), { recursive: true });
      let existing; try { existing = await fs.stat(destination); } catch { /* New asset. */ }
      if (!existing || existing.mtimeMs < stat.mtimeMs) await sharp(file).rotate().resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true }).webp({ quality }).toFile(destination);
      versions[size] = '/' + path.relative(publicRoot, destination).split(path.sep).join('/');
      if (size === 480) small += (await fs.stat(destination)).size;
    }
    originals += stat.size; manifest['/' + relative] = versions;
  }
}
await Promise.all([worker(), worker()]);
const ordered = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await fs.writeFile(path.join(root, 'src/data/imagePreviews.json'), JSON.stringify(ordered, null, 2) + '\n');
console.log(JSON.stringify({ images: files.length, originalMB: +(originals / 1048576).toFixed(1), thumbnailMB: +(small / 1048576).toFixed(1), reductionPercent: Math.round(100 * (1 - small / originals)) }));
