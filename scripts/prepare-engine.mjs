// Keep the game's relative imports stable while sourcing Tide from the pinned submodule.
// TIDE_ENGINE_DIR can point to another checkout or directly to its src/engine directory.
import { createHash } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const checkout = resolve(root, process.env.TIDE_ENGINE_DIR || 'vendor/tide');
const direct = basename(checkout) === 'engine' && basename(dirname(checkout)) === 'src';
const source = direct ? checkout : join(checkout, 'src', 'engine');
const target = join(root, 'src', 'engine');
const marker = '.tide-generated.json';
const digest = data => createHash('sha256').update(data).digest('hex');
const isModule = name => /^[a-zA-Z0-9_-]+\.ts$/.test(name);

const modules = new Map();
try {
  if ((await realpath(source)) === target) throw Error('TIDE_ENGINE_DIR must be outside the generated directory.');
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (!entry.name.endsWith('.ts')) continue;
    if (!entry.isFile() || !isModule(entry.name)) throw Error('Invalid engine module: ' + entry.name);
    modules.set(entry.name, await readFile(join(source, entry.name)));
  }
  for (const name of ['index.ts', 'game.ts', 'world-session.ts']) {
    if (!modules.has(name)) throw Error('Missing ' + name);
  }
} catch (cause) {
  throw Error('Cannot read Tide Engine. Run git submodule update --init vendor/tide or set TIDE_ENGINE_DIR.', { cause });
}

// Never overwrite a hand-maintained source tree or remove unrecognised files.
if (!(await lstat(dirname(target))).isDirectory()) throw Error('Expected a local src directory.');
await mkdir(target, { recursive: true });
if (!(await lstat(target)).isDirectory()) throw Error('Expected a local src/engine directory.');
const existing = await readdir(target, { withFileTypes: true });
if (existing.some(entry => !entry.isFile()) || (existing.length && !existing.some(entry => entry.name === marker))) {
  throw Error('Refusing to modify an unmanaged src/engine directory.');
}
const manifest = join(target, marker);
const previous = existing.length ? JSON.parse(await readFile(manifest, 'utf8')) : {};
const current = Object.fromEntries([...modules].map(([name, data]) => [name, digest(data)]));
const present = new Set();
for (const { name } of existing) {
  if (name === marker) continue;
  if (!isModule(name) || previous[name] !== digest(await readFile(join(target, name)))) {
    throw Error('Local changes in src/engine/' + name + '. Keep edits in the Tide checkout.');
  }
  present.add(name);
}
for (const [name, data] of modules) {
  if (!present.has(name) || previous[name] !== current[name]) await writeFile(join(target, name), data);
}
for (const name of present) if (!modules.has(name)) await unlink(join(target, name));
await writeFile(manifest, JSON.stringify(current) + '\n');
console.log('Tide Engine ready:', modules.size, 'modules');
